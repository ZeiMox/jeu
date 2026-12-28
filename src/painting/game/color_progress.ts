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

type Tint = { material:StandardMaterial; from:Color3; to:Color3; time:number };

// on prépare les métériaux pour les couleurs 
const { LIST, LERP_TIME } = COLORS;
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
export const collectedColors:string[] = [];
const pendingTints:Tint[] = [];
const activeTints:Tint[]  = [];

export function hasColor(name:string):boolean {
    return collectedColors.includes(name);
}
// on gère la collecte des couleurs
export function collectColor(name:string):void {
    const color = LIST.find(entry => entry.NAME === name);
    if( !color || hasColor(name) ) return;
    collectedColors.push(name);
    setWeaponPaint(color.PAINT);
    fillHudColor(name, color.PAINT);
    const stopIndex = stops.findIndex(stop => stop.name === name);
    unlockStop(stopIndex + 1);
    for( const { MATERIAL, COLOR } of color.TARGETS ) {
        const material = MATERIALS.get(MATERIAL)!;
        pendingTints.push({ material, from:material.diffuseColor.clone(), to:COLOR, time:0 });
    }
    if( activeZone === limboZone ) startTints();
}

function startTints():void {
    activeTints.push(...pendingTints.splice(0));
}
limboZone.onEnter.push(startTints);
// on fait le lerp des couleurs 
hooksRenderLoop.set('colors.tint', (dt:number) => {
    for( let i = activeTints.length - 1; i >= 0; i-- ) {
        const tint = activeTints[i];
        tint.time = Math.min(tint.time + dt, LERP_TIME);
        const t = tint.time / LERP_TIME;
        tint.from.scale(1 - t).addToRef(tint.to.scale(t), tint.material.diffuseColor);
        if( tint.time >= LERP_TIME ) activeTints.splice(i, 1);
    }
});
