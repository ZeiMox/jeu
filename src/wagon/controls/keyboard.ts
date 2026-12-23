import { KeyboardEventTypes } from "@babylonjs/core";
import { scene } from "../base.ts";

export type Keys = Record<string, boolean>;

export const hooksKeyboard:Map<string, (keys:Keys, dt:number) => void> = new Map();
const keys:Keys = {};

scene.onKeyboardObservable.add((kbInfo) => {
    keys[kbInfo.event.code] = kbInfo.type === KeyboardEventTypes.KEYDOWN;
});
scene.onBeforeRenderObservable.add(() => {
    const dt = scene.getEngine().getDeltaTime() / 1000;
    hooksKeyboard.forEach(hook => hook(keys, dt));
});