import { Color3, Color4, DefaultRenderingPipeline, ImageProcessingConfiguration, Scalar, Scene } from "@babylonjs/core";
import { scene, light } from "./base.ts";
import { getPlayerPosition, playerCamera } from "./player.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";
import { ATMOSPHERE } from "./config.ts";

/*
    Atmosphère du couloir des limbes : lumière ambiante, brouillard clair, post-traitement
    (tone mapping, bloom fort, vignette, depth of field optionnel).
    Reprise de src/wagon/atmosphere.ts, sans ciel ni soleil : le blanc est partout.
    Chaque tableau (zone) impose sa propre atmosphère : brouillard, fond, lumière ambiante.
 */

/* TYPES */
// Atmosphère d'une zone (mêmes noms que dans ATMOSPHERE, qui est celle du couloir)
export type Atmosphere = {
    FOG_COLOR        : Color3;
    FOG_DENSITY      : number;
    AMBIENT_SKY      : Color3;
    AMBIENT_GROUND   : Color3;
    AMBIENT_INTENSITY: number;
};

/* VARIABLES */
// Configurations
const {
    AMBIENT_SKY, AMBIENT_GROUND, AMBIENT_INTENSITY, FOG_COLOR, FOG_DENSITY, VIEW_DISTANCE,
    HELL_DEPTH, HELL_FOG_COLOR, HELL_FOG_DENSITY, HELL_AMBIENT, HELL_AMBIENT_GROUND, HELL_AMBIENT_INTENSITY,
    EXPOSURE, CONTRAST, BLOOM_THRESHOLD, BLOOM_WEIGHT, BLOOM_KERNEL, BLOOM_SCALE,
    VIGNETTE_WEIGHT, VIGNETTE_COLOR, DOF_ENABLED, DOF_FOCUS, DOF_F_STOP, DOF_FOCAL_LENGTH
} = ATMOSPHERE;
// Distance de vue dans les tableaux (ciels et lointains) : celle de la caméra par défaut
const ZONE_VIEW_DISTANCE = playerCamera.maxZ;
// Atmosphère imposée par la zone active (null = couloir des limbes)
let zoneAtmosphere:Atmosphere | null = null;

/* LUMIÈRE AMBIANTE */
// Blanc menthe venant du haut, un peu plus gris venant du sol
light.diffuse     = AMBIENT_SKY.clone(); // Copies : elles sont modifiées en profondeur
light.groundColor = AMBIENT_GROUND.clone();
light.specular    = Color3.Black(); // Pas de reflets dus à l'ambiance
light.intensity   = AMBIENT_INTENSITY;

/* BROUILLARD */
// Brouillard dense : le couloir semble infini, le fond se fond dans le blanc
scene.fogMode    = Scene.FOGMODE_EXP2;
scene.fogColor   = FOG_COLOR.clone();
scene.fogDensity = FOG_DENSITY;
scene.clearColor = new Color4(FOG_COLOR.r, FOG_COLOR.g, FOG_COLOR.b, 1);
// Le couloir est très long : ce que la brume a effacé n'est pas dessiné
playerCamera.maxZ = VIEW_DISTANCE;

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

/* CONTRÔLES */
// Atmosphère d'une zone, ou null pour revenir à celle du couloir
export function setZoneAtmosphere(atmosphere:Atmosphere | null):void {
    zoneAtmosphere = atmosphere;
    playerCamera.maxZ = atmosphere ? ZONE_VIEW_DISTANCE : VIEW_DISTANCE;
}

/* MISE À JOUR */
// Dans un tableau : son atmosphère. Dans le couloir : sous le sol, l'ambiance glisse vers le sombre
// et le rouge selon la profondeur du joueur (descente aux enfers)
hooksRenderLoop.set('atmosphere.update', () => {
    if( zoneAtmosphere ) {
        scene.fogColor.copyFrom(zoneAtmosphere.FOG_COLOR);
        scene.clearColor.set(scene.fogColor.r, scene.fogColor.g, scene.fogColor.b, 1);
        scene.fogDensity = zoneAtmosphere.FOG_DENSITY;
        light.diffuse.copyFrom(zoneAtmosphere.AMBIENT_SKY);
        light.groundColor.copyFrom(zoneAtmosphere.AMBIENT_GROUND);
        light.intensity = zoneAtmosphere.AMBIENT_INTENSITY;
        return;
    }
    const depth = Scalar.Clamp(-getPlayerPosition().y / HELL_DEPTH, 0, 1);
    Color3.LerpToRef(FOG_COLOR, HELL_FOG_COLOR, depth, scene.fogColor);
    scene.clearColor.set(scene.fogColor.r, scene.fogColor.g, scene.fogColor.b, 1);
    scene.fogDensity = Scalar.Lerp(FOG_DENSITY, HELL_FOG_DENSITY, depth);
    Color3.LerpToRef(AMBIENT_SKY, HELL_AMBIENT, depth, light.diffuse);
    Color3.LerpToRef(AMBIENT_GROUND, HELL_AMBIENT_GROUND, depth, light.groundColor);
    light.intensity = Scalar.Lerp(AMBIENT_INTENSITY, HELL_AMBIENT_INTENSITY, depth);
});
