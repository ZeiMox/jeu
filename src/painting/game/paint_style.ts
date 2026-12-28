import { BRUSH } from "../config.ts";
import { setBrushStrength } from "../brush.ts";
import { setPaintFilterActive } from "../paint_filter.ts";
import { limboZone } from "../paintings/zone.ts";

const { STRENGTH } = BRUSH;
// pour activer ou désactiver le style peinture
function setPaintStyle(active:boolean):void {
    setBrushStrength(active ? STRENGTH : 0);
    setPaintFilterActive(active);
}

limboZone.onExit.push(() => setPaintStyle(true));
limboZone.onEnter.push(() => setPaintStyle(false));
