import { type AbstractMesh, Mesh, Ray, Scalar, TransformNode, UniversalCamera, Vector3 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { CONTROLS, PLAYER } from "./config.ts";
import { hooksMouseMove } from "./controls/mouse.ts";
import { hooksKeyboard, type Keys } from "./controls/keyboard.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";
import { figureRoot, setFigureAlpha, setFigureMotion, setFigureVisible } from "./player_body.ts";


//réglages des touches, joueur et caméras
const { KEYS_FORWARD, KEYS_BACKWARD, KEYS_LEFT, KEYS_RIGHT, KEYS_JUMP, MOUSE_SENSITIVITY, PITCH_MIN, PITCH_MAX } = CONTROLS;
const {
    DIAMETER, HEIGHT, INITIAL_POS,
    MOVE_SPEED, JUMP_SPEED, GRAVITY, MAX_FALL_SPEED, GROUND_STICK, KNOCKBACK_DAMPING, MAX_DT, GROUND_PROBE, CEILING_RATIO, FALL_LIMIT_Y,
    CAM_DISTANCE, CAM_HEIGHT, CAM_MIN_Z, CAM_MIN_DISTANCE, CAM_WALL_MARGIN, CAM_RETURN_SPEED,
    CAM_HIDE_DISTANCE, BODY_HIDDEN_ALPHA
} = PLAYER;

//etat du joueur et caméra
const BACKWARD = new Vector3(0, 0, -1);
let verticalSpeed = 0;
let grounded      = false;
let jumpRequested = false;
let jumpHeld      = false;
let camDistance   = CAM_DISTANCE;
const knockback   = Vector3.Zero();
export let playerOnBoard = false;
let controlsEnabled = true;
let fallLimitY = FALL_LIMIT_Y;
let speedFactor = 1;
let cameraDistanceOverride:number | null = null;
const cameraShake = Vector3.Zero();
const input = Vector3.Zero();
const lastSafePosition = INITIAL_POS.clone();
//crée le joueur et sa zone de collision
export const playerRoot = new Mesh("player.root", scene);
playerRoot.position.copyFrom(INITIAL_POS);
playerRoot.ellipsoid       = new Vector3(DIAMETER / 2, HEIGHT / 2, DIAMETER / 2);
playerRoot.ellipsoidOffset = new Vector3(0, HEIGHT / 2, 0);
playerRoot.isPickable      = false;

//le parent suit le joueur
figureRoot.parent = playerRoot;

//caméra dérrière le joueur 
export const cameraPivot = new TransformNode("player.cameraPivot", scene);
cameraPivot.parent     = playerRoot;
cameraPivot.position.y = CAM_HEIGHT;
cameraPivot.position.x = DIAMETER / 2;
export const playerCamera = new UniversalCamera("player.camera", new Vector3(0, 0, -CAM_DISTANCE), scene);
playerCamera.parent = cameraPivot;
playerCamera.minZ   = CAM_MIN_Z;
playerCamera.setTarget(Vector3.Zero());
scene.activeCamera = playerCamera;
//vérifie sii une touche est pressée
function isPressed(keys:Keys, codes:string[]):boolean {
    return codes.some(code => keys[code]);
}
function isSolid(mesh:AbstractMesh):boolean {
    return mesh.checkCollisions && mesh.isEnabled() && mesh.isPickable;
}
function isCameraObstacle(mesh:AbstractMesh):boolean {
    return isSolid(mesh) && mesh.isVisible;
}
//vérifie si le joueur touche le sol
const groundRay = new Ray(Vector3.Zero(), Vector3.Down(), GROUND_PROBE * 2);
const cameraRay = new Ray(Vector3.Zero(), BACKWARD.clone(), CAM_DISTANCE + CAM_WALL_MARGIN);
function isOnGround():boolean {
    groundRay.origin.copyFrom(playerRoot.position);
    groundRay.origin.y += GROUND_PROBE;
    return scene.pickWithRay(groundRay, isSolid)?.hit ?? false;
}
//lit les touches pour le déplacement
function readKeyboard(keys:Keys):void {
    if( !controlsEnabled ) {
        input.setAll(0);
        jumpHeld = isPressed(keys, KEYS_JUMP);
        return;
    }
    input.z = (isPressed(keys, KEYS_FORWARD) ? 1 : 0) - (isPressed(keys, KEYS_BACKWARD) ? 1 : 0);
    input.x = (isPressed(keys, KEYS_RIGHT)   ? 1 : 0) - (isPressed(keys, KEYS_LEFT)     ? 1 : 0);
    const jumpPressed = isPressed(keys, KEYS_JUMP);
    if( jumpPressed && !jumpHeld ) jumpRequested = true;
    jumpHeld = jumpPressed;
}
//on tourne le joueur et la caméra de la souris
function pivotCamera(event:PointerEvent):void {
    if( !controlsEnabled ) return;
    playerRoot.rotation.y += event.movementX * MOUSE_SENSITIVITY;
    cameraPivot.rotation.x = Scalar.Clamp(
        cameraPivot.rotation.x + event.movementY * MOUSE_SENSITIVITY,
        PITCH_MIN,
        PITCH_MAX
    );
}

//on déplace le joueur à chaque image
function updatePlayer(rawDt:number):void {
    const dt = Math.min(rawDt, MAX_DT);
    if( dt <= 0 ) return;
    if( playerOnBoard ) {
        setFigureMotion(0, 0, false);
        return;
    }

    const move = playerRoot.forward.scale(input.z).addInPlace(playerRoot.right.scale(input.x));
    move.y = 0;
    if( move.lengthSquared() > 1 ) move.normalize();
    move.scaleInPlace(MOVE_SPEED * (grounded ? speedFactor : 1) * dt);

    if( jumpRequested && grounded ) {
        verticalSpeed = JUMP_SPEED;
        grounded      = false;
    }
    jumpRequested = false;
    verticalSpeed = Math.max(verticalSpeed - GRAVITY * dt, -MAX_FALL_SPEED);
    move.y        = verticalSpeed * dt;
    move.addInPlace(knockback.scale(dt));
    knockback.scaleInPlace(Math.max(1 - KNOCKBACK_DAMPING * dt, 0));

    const start  = playerRoot.position.clone();
    playerRoot.moveWithCollisions(move);
    const moved  = playerRoot.position.subtract(start);
    const movedY = moved.y;

    if( verticalSpeed > 0 && movedY < move.y * CEILING_RATIO ) verticalSpeed = 0;
    grounded = verticalSpeed <= 0 && isOnGround();
    if( grounded ) {
        verticalSpeed = -GROUND_STICK;
        lastSafePosition.copyFrom(playerRoot.position);
    }

    moved.y = 0;
    setFigureMotion(Vector3.Dot(moved, playerRoot.forward) / dt, Vector3.Dot(moved, playerRoot.right) / dt, !grounded);

    if( playerRoot.position.y < fallLimitY ) teleportPlayer(lastSafePosition);
}
//on rapproche la caméra si y'a un mur
function updateCamera(dt:number):void {
    playerRoot.computeWorldMatrix(true);
    cameraPivot.computeWorldMatrix(true);
    cameraRay.origin.copyFrom(cameraPivot.getAbsolutePosition());
    Vector3.TransformNormalToRef(BACKWARD, cameraPivot.getWorldMatrix(), cameraRay.direction);
    cameraRay.direction.normalize();
    const hit = scene.pickWithRay(cameraRay, isCameraObstacle);

    const free = cameraDistanceOverride ?? CAM_DISTANCE;
    const wanted = hit?.hit
        ? Math.min(Math.max(hit.distance - CAM_WALL_MARGIN, CAM_MIN_DISTANCE), free)
        : free;
    camDistance = wanted < camDistance ? wanted : Math.min(camDistance + CAM_RETURN_SPEED * dt, wanted);
    playerCamera.position.z = -camDistance;
    playerCamera.rotation.copyFrom(cameraShake);

    setFigureAlpha(camDistance < CAM_HIDE_DISTANCE ? BODY_HIDDEN_ALPHA : 1);
}
//on branche les fonctions sur le clavier
hooksKeyboard.set('player.readKeyboard', readKeyboard);
hooksMouseMove.set('player.pivotCamera', pivotCamera);
hooksRenderLoop.set('player.move', updatePlayer);
hooksRenderLoop.set('player.camera', updateCamera);

export function teleportPlayer(position:Vector3):void {
    playerRoot.position.copyFrom(position);
    knockback.setAll(0);
    verticalSpeed = 0;
    grounded      = false;
}
export function placePlayer(position:Vector3, yaw:number):void {
    teleportPlayer(position);
    lastSafePosition.copyFrom(position);
    playerRoot.rotation.set(0, yaw, 0);
    cameraPivot.rotation.x = 0;
}
export function setPlayerControls(enabled:boolean):void {
    controlsEnabled = enabled;
}
export function arePlayerControlsEnabled():boolean {
    return controlsEnabled;
}
export function setPlayerFallLimit(y:number = FALL_LIMIT_Y):void {
    fallLimitY = y;
}
export function setPlayerSpeedFactor(factor:number):void {
    speedFactor = factor;
}
export function isPlayerGrounded():boolean {
    return grounded;
}
export function setCameraShake(rotation:Vector3):void {
    cameraShake.copyFrom(rotation);
}
export function setCameraDistance(distance:number | null):void {
    cameraDistanceOverride = distance;
}
export function setPlayerVisible(visible:boolean):void {
    setFigureVisible(visible);
}
export function pushPlayer(velocity:Vector3):void {
    if( playerOnBoard ) return;
    knockback.set(velocity.x, 0, velocity.z);
    verticalSpeed = Math.max(verticalSpeed, velocity.y);
    grounded      = false;
}
export function getPlayerPosition():Vector3 {
    return playerRoot.getAbsolutePosition();
}

//on fait monter ou descendre le joueur 
export function boardPlayer(seat:TransformNode):void {
    playerOnBoard = true;
    playerRoot.parent = seat;
    playerRoot.position.setAll(0);
    playerRoot.rotation.y = 0;
    verticalSpeed = 0;
}
export function unboardPlayer(position:Vector3):void {
    playerRoot.computeWorldMatrix(true);
    const forward = playerRoot.forward;
    playerRoot.parent = null;
    playerRoot.rotation.set(0, Math.atan2(forward.x, forward.z), 0);
    teleportPlayer(position);
    playerOnBoard = false;
}
