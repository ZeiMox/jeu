import { KeyboardEventTypes } from "@babylonjs/core";
import { scene } from "../base.ts";

export type Keys = Record<string, boolean>;

// Hooks sur les touches pressées
export const hooksKeyboard:Map<string, (keys:Keys, dt:number) => void> = new Map();
// Liste des clés en cours d'application
const keys:Keys = {};

// Interruption : une nouvelle touche est pressée
scene.onKeyboardObservable.add((kbInfo) => {
    keys[kbInfo.event.code] = kbInfo.type === KeyboardEventTypes.KEYDOWN;
});
// Perte du focus (Alt+Tab…) : le relâchement des touches n'est pas reçu, on les relâche toutes
window.addEventListener("blur", () => {
    for( const code in keys ) keys[code] = false;
});
// Calcul d'une frame : gestion des déclencheurs
scene.onBeforeRenderObservable.add(() => {
    const dt = scene.getEngine().getDeltaTime() / 1000;
    hooksKeyboard.forEach(hook => hook(keys, dt));
});