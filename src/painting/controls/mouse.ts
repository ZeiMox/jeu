import { PointerEventTypes } from "@babylonjs/core";
import { scene } from "../base.ts";

// hooks sur les moivement de la souris
export const hooksMouseMove:Map<string, (event:PointerEvent) => void> = new Map();
export const hooksMouseClick:Map<string, () => void> = new Map();
export const hooksMouseWheel:Map<string, (direction:number) => void> = new Map();

// on gère le lock de la souris
const canvas = scene.getEngine().getRenderingCanvas()!;
export function lockPointer():void {
    Promise.resolve(canvas.requestPointerLock()).catch(() => {});
}

// on gère les événement de la souris
canvas.addEventListener("click", lockPointer);
canvas.addEventListener("wheel", (event) => {
    if( document.pointerLockElement !== canvas || event.deltaY === 0 ) return;
    hooksMouseWheel.forEach(hook => hook(Math.sign(event.deltaY))); 
}, { passive:true });

scene.onPointerObservable.add((pointerInfo) => {
    if(pointerInfo.type === PointerEventTypes.POINTERMOVE && document.pointerLockElement === canvas) {
        const event = pointerInfo.event as PointerEvent;
        hooksMouseMove.forEach(hook => hook(event));
    }
    else if( pointerInfo.type === PointerEventTypes.POINTERDOWN ) {
        hooksMouseClick.forEach(hook => hook());
    }
});