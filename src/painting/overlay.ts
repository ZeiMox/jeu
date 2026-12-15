import { type AbstractMesh, type Camera, Matrix, Vector3 } from "@babylonjs/core";
import { scene } from "./base.ts";

/*
    Image 2D posée par-dessus la scène 3D (effet « Link Click » : l'image d'un tableau remplit l'écran).
    Une boîte HTML dont on règle la position, la taille, l'opacité et le zoom ; l'image la couvre
    entièrement (recadrée au centre), comme une toile vue de près.
 */

/* TYPES */
// Rectangle à l'écran, en pixels CSS
export type ScreenRect = { left:number; top:number; width:number; height:number };

/* ÉLÉMENTS */
// Boîte qui découpe l'image
const box = document.createElement("div");
box.id = "overlay";
Object.assign(box.style, {
    position     : "fixed",
    overflow     : "hidden",
    pointerEvents: "none",
    display      : "none",
});
// Image, recadrée pour couvrir toute la boîte
const image = document.createElement("div");
Object.assign(image.style, {
    width             : "100%",
    height            : "100%",
    backgroundSize    : "cover",
    backgroundPosition: "center",
});
box.appendChild(image);
document.body.appendChild(box);

/* CONTRÔLES */
// Affiche une image
export function showOverlay(url:string):void {
    image.style.backgroundImage = `url("${url}")`;
    box.style.display = "block";
}
// Cache l'image
export function hideOverlay():void {
    box.style.display = "none";
}
// Position et taille de la boîte
export function setOverlayRect(rect:ScreenRect):void {
    box.style.left   = `${rect.left}px`;
    box.style.top    = `${rect.top}px`;
    box.style.width  = `${rect.width}px`;
    box.style.height = `${rect.height}px`;
}
// Opacité (0 à 1) et zoom de l'image dans sa boîte
export function setOverlayLook(opacity:number, zoom:number):void {
    box.style.opacity     = `${opacity}`;
    image.style.transform = `scale(${zoom})`;
}

/* OUTILS */
// Rectangle de tout l'écran de jeu
export function getFullScreenRect():ScreenRect {
    const { left, top, width, height } = scene.getEngine().getRenderingCanvasClientRect()!;
    return { left, top, width, height };
}
// Rectangle qu'occupe une mesh à l'écran (ex. la toile d'un tableau), vu par une caméra
export function getMeshScreenRect(mesh:AbstractMesh, camera:Camera):ScreenRect {
    const engine = scene.getEngine();
    const screen = getFullScreenRect();
    const renderWidth  = engine.getRenderWidth();
    const renderHeight = engine.getRenderHeight();
    const viewport  = camera.viewport.toGlobal(renderWidth, renderHeight);
    const transform = camera.getViewMatrix(true).multiply(camera.getProjectionMatrix(true));
    // Projection des coins de la boîte englobante
    mesh.computeWorldMatrix(true);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for( const corner of mesh.getBoundingInfo().boundingBox.vectorsWorld ) {
        const point = Vector3.Project(corner, Matrix.IdentityReadOnly, transform, viewport);
        minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x);
        minY = Math.min(minY, point.y); maxY = Math.max(maxY, point.y);
    }
    // Pixels de rendu → pixels CSS
    const scaleX = screen.width / renderWidth;
    const scaleY = screen.height / renderHeight;
    return {
        left  : screen.left + minX * scaleX,
        top   : screen.top + minY * scaleY,
        width : (maxX - minX) * scaleX,
        height: (maxY - minY) * scaleY,
    };
}
// Rectangle intermédiaire entre deux rectangles (t de 0 à 1)
export function lerpRect(from:ScreenRect, to:ScreenRect, t:number):ScreenRect {
    return {
        left  : from.left + (to.left - from.left) * t,
        top   : from.top + (to.top - from.top) * t,
        width : from.width + (to.width - from.width) * t,
        height: from.height + (to.height - from.height) * t,
    };
}
