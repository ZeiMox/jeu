import { ArcRotateCamera, Engine, HemisphericLight, HighlightLayer, Scene, Vector3 } from "@babylonjs/core";
import { AxesViewer } from "@babylonjs/core/Debug/axesViewer";
import "@babylonjs/core/Debug/debugLayer";
import "@babylonjs/inspector";
import { DEBUG } from "./config.ts";

const canvas = document.querySelector<HTMLCanvasElement>('#renderCanvas');
const engine = new Engine(canvas, true);
export const scene  = new Scene(engine);
const camera = new ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 2.5, 10, Vector3.Zero(), scene);
camera.setTarget(Vector3.Zero());
camera.attachControl(canvas);
camera.minZ = 0;
export const light = new HemisphericLight("light", new Vector3(0, 1, 0), scene);
light.intensity = 0.7;
export const highlightLayer = new HighlightLayer("highlight", scene);

if( DEBUG ) {
    new AxesViewer(scene, 1);
    scene.debugLayer.show({embedMode:true});
}

engine.runRenderLoop(() => scene.render());
window.addEventListener("resize", () => engine.resize());