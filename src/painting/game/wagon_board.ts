import { Vector3 } from "@babylonjs/core";
import { hooksKeyboard, type Keys } from "../controls/keyboard.ts";
import { BOARDING, CONTROLS } from "../config.ts";
import { boardPlayer, getPlayerPosition, playerOnBoard, unboardPlayer } from "../player.ts";
import { wagonRoot, wagonSeat } from "../wagon.ts";
import { cancelDeparture, getCurrentStop, isWagonStopped, requestDeparture } from "./wagon_onRails.ts";

/*
    Monter dans le wagon et en descendre avec E.
    Monter : à pied, près du wagon arrêté. Descendre : quand le wagon est arrêté à un arrêt,
    le joueur est posé du côté prévu pour cet arrêt (côté du tableau).
 */

/* VARIABLES */
// Configurations
const { KEYS_INTERACT } = CONTROLS;
const { DISTANCE, HEIGHT_DIFF, EXIT_OFFSET } = BOARDING;
// Touche maintenue : une seule action par appui
let interactHeld = false;

/* OUTILS */
// Le joueur est-il assez près du wagon pour monter ?
function isNearWagon():boolean {
    const player = getPlayerPosition();
    const wagon  = wagonRoot.position;
    const horizontal = Math.hypot(player.x - wagon.x, player.z - wagon.z);
    return horizontal <= DISTANCE && Math.abs(player.y - wagon.y) <= HEIGHT_DIFF;
}
// Point où poser le joueur en descendant : sur le côté du wagon prévu par l'arrêt
function getExitPosition():Vector3 {
    const right = Vector3.Right().applyRotationQuaternion(wagonRoot.rotationQuaternion!);
    right.y = 0;
    right.normalize();
    return wagonRoot.position.add(right.scale(getCurrentStop().exitSide * EXIT_OFFSET));
}

/* ACTIONS */
// Appui sur E : monter ou descendre, seulement wagon à l'arrêt
function interact():void {
    if( !isWagonStopped() ) return;
    if( playerOnBoard ) {
        unboardPlayer(getExitPosition());
        cancelDeparture();
    }
    else if( isNearWagon() ) {
        boardPlayer(wagonSeat);
        requestDeparture();
    }
}

/* HOOKS */
hooksKeyboard.set('wagon.board', (keys:Keys) => {
    const pressed = KEYS_INTERACT.some(code => keys[code]);
    if( pressed && !interactHeld ) interact();
    interactHeld = pressed;
});
