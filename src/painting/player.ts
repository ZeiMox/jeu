import { type AbstractMesh, Mesh, MeshBuilder, Ray, Scalar, TransformNode, UniversalCamera, Vector3 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { CONTROLS, PLAYER } from "./config.ts";
import { hooksMouseMove } from "./controls/mouse.ts";
import { hooksKeyboard, type Keys } from "./controls/keyboard.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";

/*
    Personnage contrôlé par le joueur et caméra à la 3ᵉ personne derrière l'épaule.
    Déplacements ZQSD / flèches (avance + strafe), saut, gravité, collisions avec le décor
    (toute mesh avec checkCollisions = true), retour au dernier point sûr en cas de chute,
    caméra qui se rapproche quand un mur est derrière le joueur.
 */

/* VARIABLES */
// Configurations
const { KEYS_FORWARD, KEYS_BACKWARD, KEYS_LEFT, KEYS_RIGHT, KEYS_JUMP, MOUSE_SENSITIVITY, PITCH_MIN, PITCH_MAX } = CONTROLS;
const {
    DIAMETER, HEIGHT, NOSE_POS, INITIAL_POS,
    MOVE_SPEED, JUMP_SPEED, GRAVITY, MAX_FALL_SPEED, GROUND_STICK, KNOCKBACK_DAMPING, MAX_DT, GROUND_PROBE, CEILING_RATIO, FALL_LIMIT_Y,
    CAM_DISTANCE, CAM_HEIGHT, CAM_MIN_Z, CAM_MIN_DISTANCE, CAM_WALL_MARGIN, CAM_RETURN_SPEED,
    CAM_HIDE_DISTANCE, BODY_HIDDEN_ALPHA
} = PLAYER;
// Direction « derrière » dans le repère local du pivot de caméra
const BACKWARD = new Vector3(0, 0, -1);
// États
let verticalSpeed = 0;     // Vitesse verticale (positive en montée)
let grounded      = false; // Pieds sur un sol
let jumpRequested = false; // Saut demandé pour la prochaine frame
let jumpHeld      = false; // Touche de saut maintenue : il faut la relâcher pour ressauter
let camDistance   = CAM_DISTANCE;
const knockback   = Vector3.Zero(); // Poussée extérieure horizontale, qui s'amortit
export let playerOnBoard = false; // Dans le wagon : pas de physique, le joueur suit le wagon
let controlsEnabled = true;       // Faux pendant une transition : clavier et souris ignorés
let fallLimitY = FALL_LIMIT_Y;    // Sous cette hauteur, retour au point sûr (propre à chaque zone)
let speedFactor = 1;              // Ralentissement de la marche au sol (vent…)
let cameraDistanceOverride:number | null = null; // Distance imposée à la caméra (plan cinématique)
const cameraShake = Vector3.Zero(); // Secousse de la caméra (rotation ajoutée, vent…)
// Intention de déplacement lue au clavier : x = strafe (droite +), z = avance (avant +)
const input = Vector3.Zero();
// Dernière position où le joueur avait les pieds au sol
const lastSafePosition = INITIAL_POS.clone();

/* ROOT */
// Mesh vide qui porte l'ellipsoïde de collision ; sa position = les pieds du personnage
export const playerRoot = new Mesh("player.root", scene);
playerRoot.position.copyFrom(INITIAL_POS);
playerRoot.ellipsoid       = new Vector3(DIAMETER / 2, HEIGHT / 2, DIAMETER / 2);
playerRoot.ellipsoidOffset = new Vector3(0, HEIGHT / 2, 0);
playerRoot.isPickable      = false;

/* GÉNÉRATION DU PERSONNAGE */
// Corps
export const playerBody = MeshBuilder.CreateCapsule("player.body", { radius:DIAMETER/2, height:HEIGHT }, scene);
playerBody.position.y = HEIGHT / 2;
playerBody.parent     = playerRoot;
playerBody.isPickable = false;
// Nez : indique la direction du regard
const playerNose = MeshBuilder.CreateSphere("player.nose", { diameter:DIAMETER/4, segments:8 }, scene);
playerNose.position.y = HEIGHT * NOSE_POS;
playerNose.position.z = DIAMETER / 2;
playerNose.parent     = playerRoot;
playerNose.isPickable = false;

/* CAMÉRA */
// Point de pivot pour regarder en haut / en bas, décalé sur l'épaule
export const cameraPivot = new TransformNode("player.cameraPivot", scene);
cameraPivot.parent     = playerRoot;
cameraPivot.position.y = CAM_HEIGHT;
cameraPivot.position.x = DIAMETER / 2;
// Caméra placée derrière le pivot
export const playerCamera = new UniversalCamera("player.camera", new Vector3(0, 0, -CAM_DISTANCE), scene);
playerCamera.parent = cameraPivot;
playerCamera.minZ   = CAM_MIN_Z;
playerCamera.setTarget(Vector3.Zero());
scene.activeCamera = playerCamera;

/* OUTILS */
// Une touche de la liste est-elle enfoncée ?
function isPressed(keys:Keys, codes:string[]):boolean {
    return codes.some(code => keys[code]);
}
// Le décor solide : ce qui bloque le joueur
function isSolid(mesh:AbstractMesh):boolean {
    return mesh.checkCollisions && mesh.isEnabled() && mesh.isPickable;
}
// Ce qui bloque la caméra : le décor solide visible (pas les barrières invisibles)
function isCameraObstacle(mesh:AbstractMesh):boolean {
    return isSolid(mesh) && mesh.isVisible;
}
// Rayons réutilisés à chaque frame
const groundRay = new Ray(Vector3.Zero(), Vector3.Down(), GROUND_PROBE * 2);
const cameraRay = new Ray(Vector3.Zero(), BACKWARD.clone(), CAM_DISTANCE + CAM_WALL_MARGIN);
// Y a-t-il un sol juste sous les pieds ?
function isOnGround():boolean {
    groundRay.origin.copyFrom(playerRoot.position);
    groundRay.origin.y += GROUND_PROBE;
    return scene.pickWithRay(groundRay, isSolid)?.hit ?? false;
}

/* CLAVIER */
// Lecture des touches : intention de déplacement et demande de saut
function readKeyboard(keys:Keys):void {
    // Contrôles bloqués : aucune intention
    if( !controlsEnabled ) {
        input.setAll(0);
        jumpHeld = isPressed(keys, KEYS_JUMP);
        return;
    }
    input.z = (isPressed(keys, KEYS_FORWARD) ? 1 : 0) - (isPressed(keys, KEYS_BACKWARD) ? 1 : 0);
    input.x = (isPressed(keys, KEYS_RIGHT)   ? 1 : 0) - (isPressed(keys, KEYS_LEFT)     ? 1 : 0);
    // Saut : uniquement au moment où la touche est enfoncée
    const jumpPressed = isPressed(keys, KEYS_JUMP);
    if( jumpPressed && !jumpHeld ) jumpRequested = true;
    jumpHeld = jumpPressed;
}

/* SOURIS */
// Rotation du personnage et inclinaison de la caméra
function pivotCamera(event:PointerEvent):void {
    if( !controlsEnabled ) return;
    // Gauche / droite : tout le personnage tourne
    playerRoot.rotation.y += event.movementX * MOUSE_SENSITIVITY;
    // Haut / bas : seul le pivot de la caméra s'incline
    cameraPivot.rotation.x = Scalar.Clamp(
        cameraPivot.rotation.x + event.movementY * MOUSE_SENSITIVITY,
        PITCH_MIN,
        PITCH_MAX
    );
}

/* DÉPLACEMENTS */
// Déplacement du personnage avec gravité et collisions
function updatePlayer(rawDt:number):void {
    // Pas de temps borné : après un ralentissement, on ne traverse pas les murs
    const dt = Math.min(rawDt, MAX_DT);
    if( dt <= 0 || playerOnBoard ) return;

    // Horizontal : avance + strafe dans le repère du personnage, diagonale pas plus rapide
    const move = playerRoot.forward.scale(input.z).addInPlace(playerRoot.right.scale(input.x));
    move.y = 0;
    if( move.lengthSquared() > 1 ) move.normalize();
    // Le ralentissement ne s'applique qu'au sol : un saut garde toujours sa portée
    move.scaleInPlace(MOVE_SPEED * (grounded ? speedFactor : 1) * dt);

    // Vertical : saut seulement depuis le sol, puis gravité
    if( jumpRequested && grounded ) {
        verticalSpeed = JUMP_SPEED;
        grounded      = false;
    }
    jumpRequested = false;
    verticalSpeed = Math.max(verticalSpeed - GRAVITY * dt, -MAX_FALL_SPEED);
    move.y        = verticalSpeed * dt;
    // Poussée extérieure (démon) : s'ajoute au déplacement puis s'amortit
    move.addInPlace(knockback.scale(dt));
    knockback.scaleInPlace(Math.max(1 - KNOCKBACK_DAMPING * dt, 0));

    // Déplacement avec collisions (le moteur fait glisser le joueur le long des murs)
    const startY = playerRoot.position.y;
    playerRoot.moveWithCollisions(move);
    const movedY = playerRoot.position.y - startY;

    // Plafond : en montée, si on a été arrêté, le saut s'arrête
    if( verticalSpeed > 0 && movedY < move.y * CEILING_RATIO ) verticalSpeed = 0;
    // Sol : on retient la position comme point sûr et on colle au sol (descente de pente)
    grounded = verticalSpeed <= 0 && isOnGround();
    if( grounded ) {
        verticalSpeed = -GROUND_STICK;
        lastSafePosition.copyFrom(playerRoot.position);
    }

    // Chute dans le vide : retour au dernier point sûr, pas de game over
    if( playerRoot.position.y < fallLimitY ) teleportPlayer(lastSafePosition);
}

/* CAMÉRA ANTI-MUR */
// Si un mur est entre le pivot et la caméra, la caméra se place devant le mur
function updateCamera(dt:number):void {
    // Matrices à jour après le déplacement de cette frame
    playerRoot.computeWorldMatrix(true);
    cameraPivot.computeWorldMatrix(true);
    // Rayon du pivot vers l'arrière de la caméra
    cameraRay.origin.copyFrom(cameraPivot.getAbsolutePosition());
    Vector3.TransformNormalToRef(BACKWARD, cameraPivot.getWorldMatrix(), cameraRay.direction);
    cameraRay.direction.normalize();
    const hit = scene.pickWithRay(cameraRay, isCameraObstacle);

    // Distance voulue : devant le mur, ou la distance normale
    const free = cameraDistanceOverride ?? CAM_DISTANCE;
    const wanted = hit?.hit
        ? Math.min(Math.max(hit.distance - CAM_WALL_MARGIN, CAM_MIN_DISTANCE), free)
        : free;
    // Rapprochement immédiat (pas de mur traversé), recul progressif (pas d'à-coup)
    camDistance = wanted < camDistance ? wanted : Math.min(camDistance + CAM_RETURN_SPEED * dt, wanted);
    playerCamera.position.z = -camDistance;
    // Secousse éventuelle (rotation de base nulle : la caméra regarde le pivot)
    playerCamera.rotation.copyFrom(cameraShake);

    // Caméra collée au personnage : il devient transparent pour ne pas boucher la vue
    const alpha = camDistance < CAM_HIDE_DISTANCE ? BODY_HIDDEN_ALPHA : 1;
    playerBody.visibility = alpha;
    playerNose.visibility = alpha;
}

/* HOOKS */
// Branchement sur le clavier, la souris et la boucle de rendu (déplacement puis caméra)
hooksKeyboard.set('player.readKeyboard', readKeyboard);
hooksMouseMove.set('player.pivotCamera', pivotCamera);
hooksRenderLoop.set('player.move', updatePlayer);
hooksRenderLoop.set('player.camera', updateCamera);

/* CONTRÔLES */
// Place le joueur à une position (point sûr, entrée dans un tableau…) et annule sa chute
export function teleportPlayer(position:Vector3):void {
    playerRoot.position.copyFrom(position);
    knockback.setAll(0);
    verticalSpeed = 0;
    grounded      = false;
}
// Place le joueur à pied à un nouvel endroit (entrée / sortie d'un tableau) : regard horizontal, nouveau point sûr
export function placePlayer(position:Vector3, yaw:number):void {
    teleportPlayer(position);
    lastSafePosition.copyFrom(position);
    playerRoot.rotation.set(0, yaw, 0);
    cameraPivot.rotation.x = 0;
}
// Active / bloque le clavier et la souris
export function setPlayerControls(enabled:boolean):void {
    controlsEnabled = enabled;
}
export function arePlayerControlsEnabled():boolean {
    return controlsEnabled;
}
// Hauteur de chute de la zone (mer de nuages, lave…) ; sans valeur : celle du couloir
export function setPlayerFallLimit(y:number = FALL_LIMIT_Y):void {
    fallLimitY = y;
}
// Ralentit la marche au sol (1 = vitesse normale)
export function setPlayerSpeedFactor(factor:number):void {
    speedFactor = factor;
}
// Pieds au sol ?
export function isPlayerGrounded():boolean {
    return grounded;
}
// Secousse de la caméra (angles en radians ; Vector3.Zero() pour l'arrêter)
export function setCameraShake(rotation:Vector3):void {
    cameraShake.copyFrom(rotation);
}
// Distance de la caméra imposée (plan cinématique) ; null : distance normale
export function setCameraDistance(distance:number | null):void {
    cameraDistanceOverride = distance;
}
// Affiche / cache le personnage (il « devient » un autre le temps d'un plan)
export function setPlayerVisible(visible:boolean):void {
    playerBody.isVisible = visible;
    playerNose.isVisible = visible;
}
// Pousse le joueur (démon qui le touche) : vitesse horizontale amortie + petit bond
export function pushPlayer(velocity:Vector3):void {
    if( playerOnBoard ) return;
    knockback.set(velocity.x, 0, velocity.z);
    verticalSpeed = Math.max(verticalSpeed, velocity.y);
    grounded      = false;
}
// Position du joueur dans le monde (même quand il est dans le wagon)
export function getPlayerPosition():Vector3 {
    return playerRoot.getAbsolutePosition();
}
// Monter : le joueur est rattaché à la place du wagon, face à l'avant, sans physique
export function boardPlayer(seat:TransformNode):void {
    playerOnBoard = true;
    playerRoot.parent = seat;
    playerRoot.position.setAll(0);
    playerRoot.rotation.y = 0;
    verticalSpeed = 0;
}
// Descendre : le joueur est détaché et posé à côté du wagon, en gardant la direction de son regard
export function unboardPlayer(position:Vector3):void {
    playerRoot.computeWorldMatrix(true);
    const forward = playerRoot.forward;
    playerRoot.parent = null;
    playerRoot.rotation.set(0, Math.atan2(forward.x, forward.z), 0);
    teleportPlayer(position);
    playerOnBoard = false;
}
