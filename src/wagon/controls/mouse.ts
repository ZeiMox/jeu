import { PointerEventTypes } from "@babylonjs/core";
import { scene } from "../base.ts";

export const hooksMouseMove:Map<string, (event:PointerEvent) => void> = new Map();
export const hooksMouseClick:Map<string, () => void> = new Map();

const canvas = scene.getEngine().getRenderingCanvas()!;
canvas.addEventListener("click", () => canvas.requestPointerLock());

scene.onPointerObservable.add((pointerInfo) => {
    if(pointerInfo.type === PointerEventTypes.POINTERMOVE && document.pointerLockElement === canvas) {
        const event = pointerInfo.event as PointerEvent;
        hooksMouseMove.forEach(hook => hook(event));
    }
    else if( pointerInfo.type === PointerEventTypes.POINTERDOWN ) {
        hooksMouseClick.forEach(hook => hook());
    }
});