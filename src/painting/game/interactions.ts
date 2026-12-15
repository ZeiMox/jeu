import { hooksKeyboard, type Keys } from "../controls/keyboard.ts";
import { type Vector3 } from "@babylonjs/core";
import { CONTROLS } from "../config.ts";
import { getPlayerPosition, playerOnBoard } from "../player.ts";
import { hudMessages } from "../hud.ts";

/*
    Toutes les actions de la touche E (monter, descendre, entrer dans un tableau, en sortir…).
    Chaque module y déclare ses actions ; à l'appui, une seule est déclenchée : celle de plus haute
    priorité, puis la plus proche. Le HUD affiche le libellé de l'action disponible.
 */

/* TYPES */
export type Interaction = {
    label      : string;               // Texte du HUD, ex. « Monter »
    priority   : number;               // La plus haute l'emporte (ex. regarder un cadre > wagon à côté)
    getDistance: () => number | null;  // Distance au joueur, null si l'action est impossible
    action     : () => void;
};

/* VARIABLES */
// Configurations
const { KEYS_INTERACT } = CONTROLS;
// Actions déclarées, clé 'element.action'
export const interactions:Map<string, Interaction> = new Map();
// Touche maintenue : une seule action par appui
let interactHeld = false;
// Désactivées pendant une transition (entrée dans un tableau…)
let interactionsEnabled = true;

/* CONTRÔLES */
// Action que déclencherait la touche E maintenant
export function getCurrentInteraction():Interaction | null {
    if( !interactionsEnabled ) return null;
    let best:Interaction | null = null;
    let bestDistance = Infinity;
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
// Active / désactive toutes les actions
export function setInteractionsEnabled(enabled:boolean):void {
    interactionsEnabled = enabled;
}

/* OUTILS */
// Distance horizontale entre le joueur à pied et un objet, null s'il est trop loin (pour ramasser…)
export function getNearDistance(point:Vector3, maxDistance:number, maxHeightDiff:number):number | null {
    if( playerOnBoard ) return null;
    const player = getPlayerPosition();
    const distance = Math.hypot(point.x - player.x, point.z - player.z);
    return distance <= maxDistance && Math.abs(point.y - player.y) <= maxHeightDiff ? distance : null;
}

/* HOOKS */
// Le HUD affiche l'action que déclencherait E
hudMessages.set('interactions.label', () => {
    const interaction = getCurrentInteraction();
    return interaction ? `[E] ${interaction.label}` : null;
});
// Appui sur E (front montant) : l'action disponible est déclenchée
hooksKeyboard.set('interactions.press', (keys:Keys) => {
    const pressed = KEYS_INTERACT.some(code => keys[code]);
    if( pressed && !interactHeld ) getCurrentInteraction()?.action();
    interactHeld = pressed;
});
