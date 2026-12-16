import { type Color3, type StandardMaterial } from "@babylonjs/core";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { COLORS } from "../config.ts";
import { metalMaterial, woodMaterial } from "../wagon.ts";
import { armsMaterial, handsMaterial, legsMaterial, torsoMaterial } from "../player_body.ts";
import { railMaterial, sleeperMaterial, stops } from "../rails.ts";
import { activeZone, limboZone } from "../paintings/zone.ts";
import { setWeaponPaint } from "../weapon.ts";
import { fillHudColor } from "../hud.ts";
import { unlockStop } from "./wagon_onRails.ts";

/*
    Progression des couleurs : chaque tableau rend une couleur.
    La ramasser débloque l'arrêt suivant du wagon (le mur de brume recule), donne sa couleur au pistolet,
    et colore une partie du wagon, des rails et du personnage — progressivement, une fois revenu dans le couloir.
 */

/* TYPES */
// Coloration en cours d'un matériau
type Tint = { material:StandardMaterial; from:Color3; to:Color3; time:number };

/* VARIABLES */
// Configurations
const { LIST, LERP_TIME } = COLORS;
// Matériaux qu'une couleur peut teinter, par nom
const MATERIALS = new Map<string, StandardMaterial>([
    ["wagon.wood",    woodMaterial],
    ["wagon.metal",   metalMaterial],
    ["rails.rail",    railMaterial],
    ["rails.sleeper", sleeperMaterial],
    ["player.legs",   legsMaterial],
    ["player.torso",  torsoMaterial],
    ["player.arms",   armsMaterial],
    ["player.hands",  handsMaterial],
]);
// Couleurs ramassées (noms des tableaux), dans l'ordre
export const collectedColors:string[] = [];
// Colorations en attente (on est encore dans le tableau) et en cours
const pendingTints:Tint[] = [];
const activeTints:Tint[]  = [];

/* CONTRÔLES */
// La couleur de ce tableau a-t-elle été ramassée ?
export function hasColor(name:string):boolean {
    return collectedColors.includes(name);
}
// Ramasser la couleur d'un tableau
export function collectColor(name:string):void {
    const color = LIST.find(entry => entry.NAME === name);
    if( !color || hasColor(name) ) return;
    collectedColors.push(name);
    // Le pistolet tire la dernière couleur obtenue
    setWeaponPaint(color.PAINT);
    fillHudColor(name, color.PAINT);
    // Le wagon peut aller jusqu'à l'arrêt suivant celui du tableau
    const stopIndex = stops.findIndex(stop => stop.name === name);
    unlockStop(stopIndex + 1);
    // Wagon et rails se coloreront dans le couloir
    for( const { MATERIAL, COLOR } of color.TARGETS ) {
        const material = MATERIALS.get(MATERIAL)!;
        pendingTints.push({ material, from:material.diffuseColor.clone(), to:COLOR, time:0 });
    }
    if( activeZone === limboZone ) startTints();
}

/* COLORATION */
// Les colorations en attente démarrent
function startTints():void {
    activeTints.push(...pendingTints.splice(0));
}
// Au retour dans le couloir, le joueur voit le wagon et les rails se colorer
limboZone.onEnter.push(startTints);
// Passage progressif de la couleur de départ à la nouvelle couleur
hooksRenderLoop.set('colors.tint', (dt:number) => {
    for( let i = activeTints.length - 1; i >= 0; i-- ) {
        const tint = activeTints[i];
        tint.time = Math.min(tint.time + dt, LERP_TIME);
        const t = tint.time / LERP_TIME;
        tint.from.scale(1 - t).addToRef(tint.to.scale(t), tint.material.diffuseColor);
        if( tint.time >= LERP_TIME ) activeTints.splice(i, 1);
    }
});
