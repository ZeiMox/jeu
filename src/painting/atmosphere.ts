import { Color3, Color4, DefaultRenderingPipeline, ImageProcessingConfiguration, Scene } from "@babylonjs/core";
import { scene, light } from "./base.ts";
import { playerCamera } from "./player.ts";
import { ATMOSPHERE } from "./config.ts";

/*
    Atmosphère du couloir des limbes : lumière ambiante, brouillard clair, post-traitement
    (tone mapping, bloom fort, vignette, depth of field optionnel).
    Reprise de src/wagon/atmosphere.ts, sans ciel ni soleil : le blanc est partout.
 */

/* VARIABLES */
// Configurations
const {
    AMBIENT_SKY, AMBIENT_GROUND, AMBIENT_INTENSITY, FOG_COLOR, FOG_DENSITY,
    EXPOSURE, CONTRAST, BLOOM_THRESHOLD, BLOOM_WEIGHT, BLOOM_KERNEL, BLOOM_SCALE,
    VIGNETTE_WEIGHT, VIGNETTE_COLOR, DOF_ENABLED, DOF_FOCUS, DOF_F_STOP, DOF_FOCAL_LENGTH
} = ATMOSPHERE;

/* LUMIÈRE AMBIANTE */
// Blanc menthe venant du haut, un peu plus gris venant du sol
light.diffuse     = AMBIENT_SKY;
light.groundColor = AMBIENT_GROUND;
light.specular    = Color3.Black(); // Pas de reflets dus à l'ambiance
light.intensity   = AMBIENT_INTENSITY;

/* BROUILLARD */
// Brouillard dense : le couloir semble infini, le fond se fond dans le blanc
scene.fogMode    = Scene.FOGMODE_EXP2;
scene.fogColor   = FOG_COLOR.clone();
scene.fogDensity = FOG_DENSITY;
scene.clearColor = new Color4(FOG_COLOR.r, FOG_COLOR.g, FOG_COLOR.b, 1);

/* POST-TRAITEMENT */
// Pipeline attaché à la caméra du joueur
export const pipeline = new DefaultRenderingPipeline("atmosphere.pipeline", true, scene, [playerCamera]);
pipeline.fxaaEnabled = true;
// Tone mapping ACES : ramène les valeurs lumineuses (> 1) dans l'écran
pipeline.imageProcessingEnabled = true;
pipeline.imageProcessing.toneMappingEnabled = true;
pipeline.imageProcessing.toneMappingType    = ImageProcessingConfiguration.TONEMAPPING_ACES;
pipeline.imageProcessing.exposure           = EXPOSURE;
pipeline.imageProcessing.contrast           = CONTRAST;
// Bloom fort : les ouvertures et la lumière du fond « brûlent »
pipeline.bloomEnabled   = true;
pipeline.bloomThreshold = BLOOM_THRESHOLD;
pipeline.bloomWeight    = BLOOM_WEIGHT;
pipeline.bloomKernel    = BLOOM_KERNEL;
pipeline.bloomScale     = BLOOM_SCALE;
// Vignette : bords de l'écran légèrement assombris, rendu « rêve »
pipeline.imageProcessing.vignetteEnabled = true;
pipeline.imageProcessing.vignetteWeight  = VIGNETTE_WEIGHT;
pipeline.imageProcessing.vignetteColor   = new Color4(VIGNETTE_COLOR.r, VIGNETTE_COLOR.g, VIGNETTE_COLOR.b, 0);
// Depth of field : désactivable dans config.ts
pipeline.depthOfFieldEnabled = DOF_ENABLED;
if( DOF_ENABLED ) {
    pipeline.depthOfField.focusDistance = DOF_FOCUS;
    pipeline.depthOfField.fStop         = DOF_F_STOP;
    pipeline.depthOfField.focalLength   = DOF_FOCAL_LENGTH;
}
