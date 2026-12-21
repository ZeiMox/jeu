import { Engine, HemisphericLight, HighlightLayer, Scene, Vector3 } from "@babylonjs/core";
import { AxesViewer } from "@babylonjs/core/Debug/axesViewer";
import "@babylonjs/core/Debug/debugLayer";
import { DEBUG } from "./config.ts";

/*
    Moteur, scène, lumière ambiante et highlight layer.
    La caméra est créée par player.ts (caméra à la 3ᵉ personne).
 */

/* MOTEUR ET SCÈNE */
// Zone de rendu
const canvas = document.querySelector<HTMLCanvasElement>('#renderCanvas');
// Moteur 3D
const engine = new Engine(canvas, true);
// Scène
export const scene = new Scene(engine);

/* LUMIÈRE AMBIANTE */
// Réglée par atmosphere.ts
export const light = new HemisphericLight("base.light", Vector3.Up(), scene);

/* HIGHLIGHT LAYER */
// Pour faire briller les éléments interactifs (cadres, levier…)
export const highlightLayer = new HighlightLayer("base.highlight", scene);

/* DEBUG */
// Repère à l'origine
if( DEBUG.AXES ) {
    new AxesViewer(scene, DEBUG.AXES_SIZE);
}
// Inspector chargé à la demande, en développement seulement (il est exclu du build)
if( import.meta.env.DEV && DEBUG.INSPECTOR ) {
    import("@babylonjs/inspector").then(() => scene.debugLayer.show({ embedMode:true }));
}

/* RENDU */
// Démarrage de la boucle de rendu
engine.runRenderLoop(() => scene.render());
// Redimensionnement de la fenêtre
window.addEventListener("resize", () => engine.resize());
