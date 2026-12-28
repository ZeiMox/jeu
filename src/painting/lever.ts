import { Color3, type AbstractMesh, MeshBuilder, StandardMaterial, TransformNode } from "@babylonjs/core";
import { scene, highlightLayer } from "./base.ts";
import { CORRIDOR, LEVER } from "./config.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";

//reglage et etat du levier
const {
    POSITION, YAW, BASE_SIZE, HANDLE_LENGTH, HANDLE_RADIUS, KNOB_SIZE, ANGLE_OFF, ANGLE_ON, PULL_TIME,
    BASE_COLOR, HANDLE_COLOR, KNOB_GLOW, HIGHLIGHT
} = LEVER;
const { MAX_LIGHTS } = CORRIDOR;
let pulling  = false;
let progress = 0;
let onPulled:(() => void) | null = null;
let highlighted = false;
//on place et oriente le levier
export const leverRoot = new TransformNode("lever.root", scene);
leverRoot.position.copyFrom(POSITION);
leverRoot.rotation.y = YAW;

//matériaux 
const baseMaterial = new StandardMaterial("lever.baseMaterial", scene);
baseMaterial.diffuseColor          = BASE_COLOR;
baseMaterial.specularColor         = Color3.Black();
baseMaterial.maxSimultaneousLights = MAX_LIGHTS;
const handleMaterial = new StandardMaterial("lever.handleMaterial", scene);
handleMaterial.diffuseColor          = HANDLE_COLOR;
handleMaterial.specularColor         = HANDLE_COLOR;
handleMaterial.maxSimultaneousLights = MAX_LIGHTS;
const knobMaterial = new StandardMaterial("lever.knobMaterial", scene);
knobMaterial.emissiveColor   = KNOB_GLOW;
knobMaterial.disableLighting = true;

//on fait le socle fixe avec des collision puis on place le rese autour
const base = MeshBuilder.CreateBox("lever.base", { width:BASE_SIZE.x, height:BASE_SIZE.y, depth:BASE_SIZE.z }, scene);
base.position.y      = BASE_SIZE.y / 2;
base.material        = baseMaterial;
base.checkCollisions = true;
base.parent          = leverRoot;
const pivot = new TransformNode("lever.pivot", scene);
pivot.parent     = leverRoot;
pivot.position.y = BASE_SIZE.y;
pivot.rotation.x = ANGLE_OFF;
const handle = MeshBuilder.CreateCylinder("lever.handle", { height:HANDLE_LENGTH, diameter:HANDLE_RADIUS * 2, tessellation:10 }, scene);
handle.position.y = HANDLE_LENGTH / 2;
handle.material   = handleMaterial;
handle.parent     = pivot;
const knob = MeshBuilder.CreateSphere("lever.knob", { diameter:KNOB_SIZE, segments:10 }, scene);
knob.position.y = HANDLE_LENGTH;
knob.material   = knobMaterial;
knob.parent     = pivot;
export const leverMeshes:AbstractMesh[] = [base, handle, knob];


//animation de bascule du levier
hooksRenderLoop.set('lever.pull', (dt:number) => {
    if( !pulling || progress >= 1 ) return;
    progress = Math.min(progress + dt / PULL_TIME, 1);
    const eased = progress * progress * (3 - 2 * progress);
    pivot.rotation.x = ANGLE_OFF + (ANGLE_ON - ANGLE_OFF) * eased;
    if( progress >= 1 ) onPulled?.();
});

//on tire le levier puis on appel then
export function pullLever(then:() => void):void {
    if( pulling ) return;
    pulling  = true;
    onPulled = then;
    setLeverHighlight(false);
}

//vrai quand le joueur à tiré le levier
export function isLeverPulled():boolean {
    return pulling;
}

//on ajoute ou retire le contour lumineux du manche ou de la boule
export function setLeverHighlight(on:boolean):void {
    if( on === highlighted ) return;
    highlighted = on;
    for( const mesh of [handle, knob] ) {
        if( on ) highlightLayer.addMesh(mesh, HIGHLIGHT);
        else highlightLayer.removeMesh(mesh);
    }
}
