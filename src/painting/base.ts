import { Engine, HemisphericLight, HighlightLayer, Scene, Vector3 } from "@babylonjs/core";
import { AxesViewer } from "@babylonjs/core/Debug/axesViewer";
import "@babylonjs/core/Debug/debugLayer";
import { DEBUG } from "./config.ts";


// création du moteur et de la scène du jeu
const canvas = document.querySelector<HTMLCanvasElement>('#renderCanvas');
const engine = new Engine(canvas, true);
export const scene = new Scene(engine);

export const light = new HemisphericLight("base.light", Vector3.Up(), scene);

export const highlightLayer = new HighlightLayer("base.highlight", scene);

// outils de debugs
if( DEBUG.AXES ) {
    new AxesViewer(scene, DEBUG.AXES_SIZE);
}
if( import.meta.env.DEV && DEBUG.INSPECTOR ) {
    import("@babylonjs/inspector").then(() => scene.debugLayer.show({ embedMode:true }));
}


// on redessine la scène pour s'adapter à la taille de l'ecran
engine.runRenderLoop(() => scene.render());
window.addEventListener("resize", () => engine.resize());
