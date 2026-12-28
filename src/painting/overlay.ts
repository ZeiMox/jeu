import { type AbstractMesh, type Camera, Matrix, Vector3 } from "@babylonjs/core";
import { scene } from "./base.ts";

export type ScreenRect = { left:number; top:number; width:number; height:number };

//cadre fixe qui coupe ce qui dépasse 
const box = document.createElement("div");
box.id = "overlay";
Object.assign(box.style, {
    position     : "fixed",
    overflow     : "hidden",
    pointerEvents: "none",
    display      : "none",
});
const image = document.createElement("div");
Object.assign(image.style, {
    width             : "100%",
    height            : "100%",
    backgroundSize    : "cover",
    backgroundPosition: "center",
});
box.appendChild(image);
document.body.appendChild(box);

//affichage, position, apparence de l'overlay
export function showOverlay(url:string):void {
    image.style.backgroundImage = `url("${url}")`;
    box.style.display = "block";
}
//on le cache
export function hideOverlay():void {
    box.style.display = "none";
}
//change taille et position
export function setOverlayRect(rect:ScreenRect):void {
    box.style.left   = `${rect.left}px`;
    box.style.top    = `${rect.top}px`;
    box.style.width  = `${rect.width}px`;
    box.style.height = `${rect.height}px`;
}
//change la tranparence
export function setOverlayLook(opacity:number, zoom:number):void {
    box.style.opacity     = `${opacity}`;
    image.style.transform = `scale(${zoom})`;
}

//donne la taille du fullscreen
export function getFullScreenRect():ScreenRect {
    const { left, top, width, height } = scene.getEngine().getRenderingCanvasClientRect()!;
    return { left, top, width, height };
}

//on trouve un objet 3d pour poser l'overlay dessus
export function getMeshScreenRect(mesh:AbstractMesh, camera:Camera):ScreenRect {
    const engine = scene.getEngine();
    const screen = getFullScreenRect();
    const renderWidth  = engine.getRenderWidth();
    const renderHeight = engine.getRenderHeight();
    const viewport  = camera.viewport.toGlobal(renderWidth, renderHeight);
    const transform = camera.getViewMatrix(true).multiply(camera.getProjectionMatrix(true));
    mesh.computeWorldMatrix(true);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for( const corner of mesh.getBoundingInfo().boundingBox.vectorsWorld ) {
        const point = Vector3.Project(corner, Matrix.IdentityReadOnly, transform, viewport);
        minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x);
        minY = Math.min(minY, point.y); maxY = Math.max(maxY, point.y);
    }
    const scaleX = screen.width / renderWidth;
    const scaleY = screen.height / renderHeight;
    return {
        left  : screen.left + minX * scaleX,
        top   : screen.top + minY * scaleY,
        width : (maxX - minX) * scaleX,
        height: (maxY - minY) * scaleY,
    };
}
//on calcule une position entre 2 points pour animer l'overlay
export function lerpRect(from:ScreenRect, to:ScreenRect, t:number):ScreenRect {
    return {
        left  : from.left + (to.left - from.left) * t,
        top   : from.top + (to.top - from.top) * t,
        width : from.width + (to.width - from.width) * t,
        height: from.height + (to.height - from.height) * t,
    };
}
