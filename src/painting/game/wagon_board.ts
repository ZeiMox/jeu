import { Vector3 } from "@babylonjs/core";
import { BOARDING } from "../config.ts";
import { boardPlayer, getPlayerPosition, playerOnBoard, unboardPlayer } from "../player.ts";
import { wagonRoot, wagonSeat } from "../wagon.ts";
import { cancelDeparture, getCurrentStop, isLastStop, isNextStopLocked, isWagonStopped, requestDeparture } from "./wagon_onRails.ts";
import { interactions } from "./interactions.ts";

/*
    Monter dans le wagon et en descendre avec E.
    Monter : à pied, près du wagon arrêté. Descendre : quand le wagon est arrêté à un arrêt,
    le joueur est posé du côté prévu pour cet arrêt (côté du tableau).
 */

/* VARIABLES */
// Configurations
const { DISTANCE, HEIGHT_DIFF, EXIT_OFFSET, PRIORITY } = BOARDING;

/* OUTILS */
// Distance du joueur au wagon, null s'il est trop loin pour monter
function getBoardingDistance():number | null {
    const player = getPlayerPosition();
    const wagon  = wagonRoot.position;
    const horizontal = Math.hypot(player.x - wagon.x, player.z - wagon.z);
    return horizontal <= DISTANCE && Math.abs(player.y - wagon.y) <= HEIGHT_DIFF ? horizontal : null;
}
// Point où poser le joueur en descendant : sur le côté du wagon prévu par l'arrêt
function getExitPosition():Vector3 {
    const right = Vector3.Right().applyRotationQuaternion(wagonRoot.rotationQuaternion!);
    right.y = 0;
    right.normalize();
    return wagonRoot.position.add(right.scale(getCurrentStop().exitSide * EXIT_OFFSET));
}

/* ACTIONS */
// Monter : à pied, wagon à l'arrêt et à portée (plus à la fin : le HUD y montre le levier, juste à côté)
interactions.set('wagon.board', {
    label      : "Monter",
    priority   : PRIORITY,
    getDistance: () => !playerOnBoard && isWagonStopped() && !isLastStop() ? getBoardingDistance() : null,
    action     : () => {
        boardPlayer(wagonSeat);
        requestDeparture();
    },
});
// Descendre : dans le wagon à l'arrêt ; le libellé dit pourquoi il ne repart pas
interactions.set('wagon.unboard', {
    get label() {
        return isNextStopLocked() ? "Descendre · Le wagon attend la couleur de ce tableau" : "Descendre";
    },
    priority   : PRIORITY,
    getDistance: () => playerOnBoard && isWagonStopped() ? 0 : null,
    action     : () => {
        unboardPlayer(getExitPosition());
        cancelDeparture();
    },
});
