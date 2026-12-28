import { hooksKeyboard, type Keys } from "../controls/keyboard.ts";
import { type Vector3 } from "@babylonjs/core";
import { CONTROLS } from "../config.ts";
import { getPlayerPosition, playerOnBoard } from "../player.ts";
import { hudMessages } from "../hud.ts";

export type Interaction = {
    label      : string;
    priority   : number;
    getDistance: () => number | null;
    action     : () => void;
};
// on gère les interactions
const { KEYS_INTERACT } = CONTROLS;
export const interactions:Map<string, Interaction> = new Map();
let interactHeld = false;
let interactionsEnabled = true;

// on récupère l'interaction la plus proche
export function getCurrentInteraction():Interaction | null {
    if( !interactionsEnabled ) return null;
    let best:Interaction | null = null;
    let bestDistance = Infinity; // la distance de l'interaction la plus proche
    for( const interaction of interactions.values() ) {
        const distance = interaction.getDistance();
        if( distance === null ) continue;
        const better = best === null
            || interaction.priority > best.priority
            || (interaction.priority === best.priority && distance < bestDistance);
        if( better ) {
            best         = interaction;
            bestDistance = distance;
        }
    }
    return best;
}
export function setInteractionsEnabled(enabled:boolean):void {
    interactionsEnabled = enabled;
}
// on récupère la distance entre le joueur et un point
export function getNearDistance(point:Vector3, maxDistance:number, maxHeightDiff:number):number | null {
    if( playerOnBoard ) return null;
    const player = getPlayerPosition();
    const distance = Math.hypot(point.x - player.x, point.z - player.z);
    return distance <= maxDistance && Math.abs(point.y - player.y) <= maxHeightDiff ? distance : null;
}
// on affiche le message d'intéraction
hudMessages.set('interactions.label', () => {
    const interaction = getCurrentInteraction();
    return interaction ? `[E] ${interaction.label}` : null;
});

// on gère l'appui sur la touche d'interaction
hooksKeyboard.set('interactions.press', (keys:Keys) => {
    const pressed = KEYS_INTERACT.some(code => keys[code]);
    if( pressed && !interactHeld ) getCurrentInteraction()?.action();
    interactHeld = pressed;
});
