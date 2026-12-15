import { MeshBuilder, Scalar, TransformNode, UniversalCamera, Vector3 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { CONTROLS, PLAYER } from "./config.ts";
import { hooksMouseMove } from "./controls/mouse.ts";
import { hooksKeyboard, type Keys } from "./controls/keyboard.ts";

/*
    Personnage contrôlé par le joueur et caméra à la 3ᵉ personne derrière l'épaule.
    Repris de src/wagon/player.ts. Le strafe, le saut, les collisions et la caméra anti-mur
    arrivent à l'étape 2 ; monter / descendre du wagon à l'étape 4.
 */

/* VARIABLES */
// Configurations
const { MOUSE_SENSITIVITY, PITCH_MIN, PITCH_MAX, MOVE_SPEED } = CONTROLS;
const { DIAMETER, HEIGHT, NOSE_POS, INITIAL_POS, CAM_DISTANCE, CAM_HEIGHT, CAM_MIN_Z } = PLAYER;

/* ROOT */
// Copie de la position initiale : la constante de config ne doit pas bouger avec le joueur
export const playerRoot = new TransformNode("player.root", scene);
playerRoot.position.copyFrom(INITIAL_POS);

/* GÉNÉRATION DU PERSONNAGE */
// Corps
export const playerBody = MeshBuilder.CreateCapsule("player.body", { radius:DIAMETER/2, height:HEIGHT }, scene);
playerBody.position.y = HEIGHT / 2;
playerBody.parent     = playerRoot;
// Nez : indique la direction du regard
const playerNose = MeshBuilder.CreateSphere("player.nose", { diameter:DIAMETER/4, segments:8 }, scene);
playerNose.position.y = HEIGHT * NOSE_POS;
playerNose.position.z = DIAMETER / 2;
playerNose.parent     = playerRoot;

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

/* MOUVEMENTS */
// Avancer / reculer dans la direction du regard
function movePlayer(keys:Keys, dt:number):void {
    let move = 0;
    if( keys["KeyW"] || keys["ArrowUp"] )   move += 1;
    if( keys["KeyS"] || keys["ArrowDown"] ) move -= 1;
    if( move !== 0 ) {
        playerRoot.position.addInPlace(playerRoot.forward.scale(move * MOVE_SPEED * dt));
    }
}
// Rotation du personnage et inclinaison de la caméra
function pivotCamera(event:PointerEvent):void {
    // Gauche / droite : tout le personnage tourne
    playerRoot.rotation.y += event.movementX * MOUSE_SENSITIVITY;
    // Haut / bas : seul le pivot de la caméra s'incline
    cameraPivot.rotation.x = Scalar.Clamp(
        cameraPivot.rotation.x + event.movementY * MOUSE_SENSITIVITY,
        PITCH_MIN,
        PITCH_MAX
    );
}

/* HOOKS */
// Branchement sur le clavier et la souris
hooksKeyboard.set('player.move', movePlayer);
hooksMouseMove.set('player.pivotCamera', pivotCamera);
