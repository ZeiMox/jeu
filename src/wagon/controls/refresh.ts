import { scene } from "../base.ts";

export const hooksRenderLoop:Map<string, (td:number) => void> = new Map();

scene.onBeforeRenderObservable.add(() => {
    const dt = scene.getEngine().getDeltaTime() / 1000;
    hooksRenderLoop.forEach(hook => hook(dt));
});