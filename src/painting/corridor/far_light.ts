import { Color3, MeshBuilder, PointLight, StandardMaterial, TransformNode } from "@babylonjs/core";
import { scene } from "../base.ts";
import { FAR_LIGHT } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { getPlayerPosition } from "../player.ts";

/*
    Lumière au fond du couloir : l'élément qui attire l'œil.
    Elle reste toujours à la même distance devant le joueur : on ne l'atteint jamais.
    Elle s'arrête à MAX_Z (derrière la porte de la fin, étape 7).
 */

/* VARIABLES */
// Configurations
const {
    DISTANCE, HEIGHT, MAX_Z, DIAMETER, COLOR, LIGHT_COLOR, LIGHT_INTENSITY, LIGHT_RANGE, PULSE_SPEED, PULSE_AMOUNT
} = FAR_LIGHT;
// Temps écoulé, pour la respiration de la lumière
let time = 0;

/* ROOT */
export const farLightRoot = new TransformNode("farLight.root", scene);
farLightRoot.position.set(0, HEIGHT, DISTANCE);

/* GÉNÉRATION */
// Disque lumineux : ignore le brouillard pour percer la brume, le bloom fait le halo
const glowMaterial = new StandardMaterial("farLight.material", scene);
glowMaterial.disableLighting = true;
glowMaterial.emissiveColor   = COLOR.clone(); // Copie : elle respire à chaque frame (sans toucher à la config)
glowMaterial.diffuseColor    = Color3.Black();
glowMaterial.fogEnabled      = false;
const glow = MeshBuilder.CreateSphere("farLight.glow", { diameter:DIAMETER }, scene);
glow.material   = glowMaterial;
glow.parent     = farLightRoot;
glow.isPickable = false;
// Vraie lumière ponctuelle, qui éclaire le couloir devant le joueur
export const farLight = new PointLight("farLight.light", glow.position.clone(), scene);
farLight.parent    = farLightRoot;
farLight.diffuse   = LIGHT_COLOR;
farLight.specular  = LIGHT_COLOR;
farLight.intensity = LIGHT_INTENSITY;
farLight.range     = LIGHT_RANGE;

/* MISE À JOUR */
// La lumière recule avec le joueur et respire doucement
hooksRenderLoop.set('farLight.follow', (dt:number) => {
    farLightRoot.position.z = Math.min(getPlayerPosition().z + DISTANCE, MAX_Z);
    time += dt;
    const pulse = 1 + Math.sin(time * PULSE_SPEED) * PULSE_AMOUNT;
    farLight.intensity = LIGHT_INTENSITY * pulse;
    glowMaterial.emissiveColor.copyFrom(COLOR).scaleInPlace(pulse);
});
