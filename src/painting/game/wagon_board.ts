import { Vector3 } from "@babylonjs/core";
import { BOARDING } from "../config.ts";
import { boardPlayer, getPlayerPosition, playerOnBoard, unboardPlayer } from "../player.ts";
import { wagonRoot, wagonSeat } from "../wagon.ts";
import { cancelDeparture, getCurrentStop, isLastStop, isNextStopLocked, isWagonStopped, requestDeparture } from "./wagon_onRails.ts";
import { interactions } from "./interactions.ts";

const { DISTANCE, HEIGHT_DIFF, EXIT_OFFSET, PRIORITY } = BOARDING;

// distance entre le joueur et le wagon pour rentrer
function getBoardingDistance():number | null {
    const player = getPlayerPosition();
    const wagon  = wagonRoot.position;
    const horizontal = Math.hypot(player.x - wagon.x, player.z - wagon.z);
    return horizontal <= DISTANCE && Math.abs(player.y - wagon.y) <= HEIGHT_DIFF ? horizontal : null;
}
// La position quannd on sort du wagon
function getExitPosition():Vector3 {
    const right = Vector3.Right().applyRotationQuaternion(wagonRoot.rotationQuaternion!);
    right.y = 0;
    right.normalize();
    return wagonRoot.position.add(right.scale(getCurrentStop().exitSide * EXIT_OFFSET));
}

//Message pour dire de monter en fonction de la disctance
interactions.set('wagon.board', {
    label      : "Monter",
    priority   : PRIORITY,
    getDistance: () => !playerOnBoard && isWagonStopped() && !isLastStop() ? getBoardingDistance() : null,
    action     : () => {
        boardPlayer(wagonSeat);
        requestDeparture();
    },
});

//message pour dire de descendre quand on est devant un tableau et le tableau est prioritaire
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
