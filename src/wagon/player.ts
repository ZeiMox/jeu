import { scene } from "./base.ts";
import { MeshBuilder, Scalar, TransformNode, UniversalCamera, Vector3 } from "@babylonjs/core";
import { CONTROLS, PLAYER } from "./config.ts";
import { hooksMouseMove } from "./controls/mouse.ts";
import { hooksKeyboard, type Keys } from "./controls/keyboard.ts";
import { wagonHitbox, wagonRoot } from "./wagon.ts";

const { MOUSE_SENSITIVITY, PITCH_MIN, PITCH_MAX, MOVE_SPEED } = CONTROLS;
const { DIAMETER, HEIGHT, NOSE_POS, INITIAL_POS, CAM_DISTANCE, CAM_HEIGHT } = PLAYER;
export let playerReady   = false;
export let playerOnBoard = false;

export const playerRoot = new TransformNode('player.root', scene);
playerRoot.position = INITIAL_POS;

export const playerBody      = MeshBuilder.CreateCapsule("player.body", { radius:DIAMETER/2, height:HEIGHT }, scene);
playerBody.position.y = HEIGHT / 2;
playerBody.parent     = playerRoot;
const playerNose      = MeshBuilder.CreateSphere("player.nose", { diameter:DIAMETER/4, segments:8 }, scene);
playerNose.position.y = HEIGHT * NOSE_POS;
playerNose.position.z = DIAMETER / 2;
playerNose.parent     = playerRoot;

export const cameraPivot      = new TransformNode("player.cameraPivot", scene);
cameraPivot.parent     = playerRoot;
cameraPivot.position.y = CAM_HEIGHT;
cameraPivot.position.x = DIAMETER / 2;
const camera    = new UniversalCamera("player.camera", new Vector3(0, 0, -CAM_DISTANCE), scene);
camera.parent   = cameraPivot;
camera.setTarget(Vector3.Zero());
scene.activeCamera = camera;

function movePlayer(keys:Keys, dt:number):void {
    if( playerOnBoard ) return;

    let move = 0;
    if (keys["KeyW"] || keys["ArrowUp"])   move += 1;
    if (keys["KeyS"] || keys["ArrowDown"]) move -= 1;
    if (move !== 0) {
        const forward = playerRoot.forward;
        playerRoot.position.addInPlace(forward.scale(move * MOVE_SPEED * dt));
    }
}
function pivotCamera(event:PointerEvent):void {
    playerRoot.rotation.y += event.movementX * MOUSE_SENSITIVITY;
    cameraPivot.rotation.x = Scalar.Clamp(
        cameraPivot.rotation.x + event.movementY * MOUSE_SENSITIVITY,
        PITCH_MIN,
        PITCH_MAX
    );
}
hooksKeyboard.set('player.move', movePlayer);
hooksMouseMove.set('player.pivotCamera', pivotCamera);

export function setOnBoard() {
    playerOnBoard       = true;
    playerRoot.position = wagonRoot.position;
    wagonHitbox.dispose();
}
export function setOutBoard() {
    playerRoot.position = Vector3.Zero().add(wagonRoot.position).add(new Vector3(1.5, 0, 0));
    playerOnBoard       = false;
}

setTimeout(() => {
    playerReady = true;
}, 100);
