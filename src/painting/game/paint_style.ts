import { BRUSH } from "../config.ts";
import { setBrushStrength } from "../brush.ts";
import { setPaintFilterActive } from "../paint_filter.ts";
import { limboZone } from "../paintings/zone.ts";

/*
    Rendu « peinture » seulement dans les tableaux : les limbes restent lisses et blanches.
    En quittant les limbes (entrée dans un tableau), coups de pinceau sur les matériaux et filtre peinture ;
    en y revenant, couleurs plates et image d'origine.
 */

/* VARIABLES */
// Configurations
const { STRENGTH } = BRUSH;

/* CONTRÔLES */
// Rendu peinture actif ou non
function setPaintStyle(active:boolean):void {
    setBrushStrength(active ? STRENGTH : 0);
    setPaintFilterActive(active);
}

/* HOOKS */
// Le jeu commence dans les limbes : rien à faire au départ
limboZone.onExit.push(() => setPaintStyle(true));
limboZone.onEnter.push(() => setPaintStyle(false));
