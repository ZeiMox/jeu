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

/*
    Levier → porte. Le joueur, à pied et assez près, vise le levier (centre de l'écran, ou curseur
    si la souris n'est pas capturée) ou se tourne simplement vers lui : il s'illumine et le HUD l'indique.
    Un clic le fait basculer,
    puis la porte s'ouvre et le mur de brume recule derrière la lumière.
 */

/* VARIABLES */
// Configurations
const { DISTANCE, FACING_DOT } = LEVER;
const { OPEN_DELAY, MIST_Z_OPEN } = DOOR;
// Le levier est-il visé en ce moment ?
let targeted = false;

/* OUTILS */
// Une pièce du levier ?
function isLeverMesh(mesh:AbstractMesh):boolean {
    return leverMeshes.includes(mesh);
}
// Le joueur vise-t-il le levier, d'assez près ?
function isLeverTargeted():boolean {
    if( isLeverPulled() || playerOnBoard || !arePlayerControlsEnabled() ) return false;
    // Il faut les couleurs des trois tableaux
    if( collectedColors.length < COLORS.LIST.length ) return false;
    const player = getPlayerPosition();
    const lever  = leverRoot.position;
    if( Math.hypot(player.x - lever.x, player.z - lever.z) > DISTANCE || Math.abs(player.y - lever.y) > DISTANCE ) return false;
    // Tourné vers le levier : suffisant
    const toLever = lever.subtract(player);
    const forward = playerRoot.forward;
    toLever.y = forward.y = 0;
    if( Vector3.Dot(forward.normalize(), toLever.normalize()) >= FACING_DOT ) return true;
    // Souris capturée : le centre de l'écran ; sinon le curseur
    const locked = document.pointerLockElement === scene.getEngine().getRenderingCanvas();
    const hit = locked
        ? scene.pickWithRay(playerCamera.getForwardRay(undefined, playerCamera.getWorldMatrix(), playerCamera.globalPosition))
        : scene.pick(scene.pointerX, scene.pointerY);
    return !!hit?.pickedMesh && isLeverMesh(hit.pickedMesh);
}

/* MISE À JOUR */
// Surbrillance et message quand on vise le levier
hooksRenderLoop.set('lever.target', () => {
    targeted = isLeverTargeted();
    setLeverHighlight(targeted);
});
hudMessages.set('lever.hint', () => targeted ? "[Clic] Actionner le levier" : null);

/* CLIC */
// Le levier bascule, puis la porte s'ouvre et la brume recule
hooksMouseClick.set('lever.click', () => {
    if( !targeted ) return;
    pullLever(() => {
        openDoor(OPEN_DELAY);
        setMistWallZ(MIST_Z_OPEN);
    });
});
