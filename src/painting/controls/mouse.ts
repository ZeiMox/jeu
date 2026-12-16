import { PointerEventTypes } from "@babylonjs/core";
import { scene } from "../base.ts";

// Hooks sur les mouvements de la souris
export const hooksMouseMove:Map<string, (event:PointerEvent) => void> = new Map();
// Hooks sur les clics de la souris
export const hooksMouseClick:Map<string, () => void> = new Map();
// Hooks sur la molette (sens : +1 vers le bas, -1 vers le haut), souris capturée
export const hooksMouseWheel:Map<string, (direction:number) => void> = new Map();

// Chargement du canvas
const canvas = scene.getEngine().getRenderingCanvas()!;
// Capture de la souris. Le navigateur peut la refuser (clic juste après Échap, page sans focus…) :
// sans conséquence, le prochain clic réessaiera ; on évite seulement l'erreur non gérée dans la console
export function lockPointer():void {
    Promise.resolve(canvas.requestPointerLock()).catch(() => {});
}
// Interruption : un clic est détecté
canvas.addEventListener("click", lockPointer);
// Interruption : la molette tourne
canvas.addEventListener("wheel", (event) => {
    if( document.pointerLockElement !== canvas || event.deltaY === 0 ) return;
    hooksMouseWheel.forEach(hook => hook(Math.sign(event.deltaY)));
}, { passive:true });

// Interruptions de la souris
scene.onPointerObservable.add((pointerInfo) => {
    // Mouvement
    if(pointerInfo.type === PointerEventTypes.POINTERMOVE && document.pointerLockElement === canvas) {
        const event = pointerInfo.event as PointerEvent;
        hooksMouseMove.forEach(hook => hook(event));
    }
    // Clique
    else if( pointerInfo.type === PointerEventTypes.POINTERDOWN ) {
        hooksMouseClick.forEach(hook => hook());
    }
});