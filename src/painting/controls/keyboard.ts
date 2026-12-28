import { KeyboardEventTypes } from "@babylonjs/core";
import { scene } from "../base.ts";

export type Keys = Record<string, boolean>;

// gestions du clavier
export const hooksKeyboard:Map<string, (keys:Keys, dt:number) => void> = new Map();
const keys:Keys = {};

// on observe les événements du clavier
scene.onKeyboardObservable.add((kbInfo) => {
    keys[kbInfo.event.code] = kbInfo.type === KeyboardEventTypes.KEYDOWN;
});

// on ajout un event pour reset les touches quand on quitte l'écran
window.addEventListener("blur", () => {
    for( const code in keys ) keys[code] = false;
});
scene.onBeforeRenderObservable.add(() => {
    const dt = scene.getEngine().getDeltaTime() / 1000;
    hooksKeyboard.forEach(hook => hook(keys, dt));
});