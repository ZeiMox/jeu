import { type AbstractMesh, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { COLORS, DOOR, LEVER } from "../config.ts";
import { hooksMouseClick } from "../controls/mouse.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { arePlayerControlsEnabled, getPlayerPosition, playerCamera, playerOnBoard, playerRoot } from "../player.ts";
import { isLeverPulled, leverMeshes, leverRoot, pullLever, setLeverHighlight } from "../lever.ts";
import { openDoor } from "../door.ts";
import { setMistWallZ } from "../mist_wall.ts";
import { hudMessages } from "../hud.ts";
import { collectedColors } from "./color_progress.ts";

const { DISTANCE, FACING_DOT } = LEVER;
const { OPEN_DELAY, MIST_Z_OPEN } = DOOR;
let targeted = false;

// on vérifie si le mesh est un levier
function isLeverMesh(mesh:AbstractMesh):boolean {
    return leverMeshes.includes(mesh);
}
// on vérifie sur le levier et la cible du joueur sont alignés
function isLeverTargeted():boolean {
    if( isLeverPulled() || playerOnBoard || !arePlayerControlsEnabled() ) return false;
    if( collectedColors.length < COLORS.LIST.length ) return false;
    const player = getPlayerPosition();
    const lever  = leverRoot.position;
    if( Math.hypot(player.x - lever.x, player.z - lever.z) > DISTANCE || Math.abs(player.y - lever.y) > DISTANCE ) return false;
    const toLever = lever.subtract(player);
    const forward = playerRoot.forward;
    toLever.y = forward.y = 0;
    if( Vector3.Dot(forward.normalize(), toLever.normalize()) >= FACING_DOT ) return true;
    const locked = document.pointerLockElement === scene.getEngine().getRenderingCanvas();
    const hit = locked
        ? scene.pickWithRay(playerCamera.getForwardRay(undefined, playerCamera.getWorldMatrix(), playerCamera.globalPosition))
        : scene.pick(scene.pointerX, scene.pointerY);
    return !!hit?.pickedMesh && isLeverMesh(hit.pickedMesh);
}

// on met à jour le levier et la cible du joueur
hooksRenderLoop.set('lever.target', () => {
    targeted = isLeverTargeted();
    setLeverHighlight(targeted);
});
// on affiche le message d'interaction
hudMessages.set('lever.hint', () => targeted ? "[Clic] Actionner le levier" : null);
// on gère le clic
hooksMouseClick.set('lever.click', () => {
    if( !targeted ) return;
    pullLever(() => {
        openDoor(OPEN_DELAY);
        setMistWallZ(MIST_Z_OPEN);
    });
});
