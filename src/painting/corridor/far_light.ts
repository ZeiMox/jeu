import { Color3, MeshBuilder, PointLight, StandardMaterial, TransformNode } from "@babylonjs/core";
import { scene } from "../base.ts";
import { FAR_LIGHT } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { getPlayerPosition } from "../player.ts";

// on crée la lumière
const {
    DISTANCE, HEIGHT, MAX_Z, DIAMETER, COLOR, LIGHT_COLOR, LIGHT_INTENSITY, LIGHT_RANGE, PULSE_SPEED, PULSE_AMOUNT
} = FAR_LIGHT;
let time = 0;

export const farLightRoot = new TransformNode("farLight.root", scene);
farLightRoot.position.set(0, HEIGHT, DISTANCE);

// on crée la sphère
const glowMaterial = new StandardMaterial("farLight.material", scene);
glowMaterial.disableLighting = true;
glowMaterial.emissiveColor   = COLOR.clone();
glowMaterial.diffuseColor    = Color3.Black();
glowMaterial.fogEnabled      = false;
const glow = MeshBuilder.CreateSphere("farLight.glow", { diameter:DIAMETER }, scene);
glow.material   = glowMaterial;
glow.parent     = farLightRoot;
glow.isPickable = false;
export const farLight = new PointLight("farLight.light", glow.position.clone(), scene);
farLight.parent    = farLightRoot;
farLight.diffuse   = LIGHT_COLOR;
farLight.specular  = LIGHT_COLOR;
farLight.intensity = LIGHT_INTENSITY;
farLight.range     = LIGHT_RANGE;

// on fait suivre la lumière au joueur
hooksRenderLoop.set('farLight.follow', (dt:number) => {
    farLightRoot.position.z = Math.min(getPlayerPosition().z + DISTANCE, MAX_Z);
    time += dt;
    const pulse = 1 + Math.sin(time * PULSE_SPEED) * PULSE_AMOUNT;
    farLight.intensity = LIGHT_INTENSITY * pulse;
    glowMaterial.emissiveColor.copyFrom(COLOR).scaleInPlace(pulse);
});
