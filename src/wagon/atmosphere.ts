import {
    Color3, Color4, DefaultRenderingPipeline, DirectionalLight, DynamicTexture,
    ImageProcessingConfiguration, MeshBuilder, Scene, StandardMaterial
} from "@babylonjs/core";
import { scene, light } from "./base.ts";
import { ATMOSPHERE } from "./config.ts";

const {
    SKY_SIZE, SKY_COLORS, SUN_DISTANCE, SUN_DIR, SUN_COLOR, SUN_INTENSITY, SUN_DISK_SIZE, SUN_DISK_GLOW,
    AMBIENT_SKY, AMBIENT_GROUND, AMBIENT_INTENSITY, FOG_COLOR, FOG_DENSITY,
    EXPOSURE, CONTRAST, BLOOM_THRESHOLD, BLOOM_WEIGHT, BLOOM_KERNEL, BLOOM_SCALE
} = ATMOSPHERE;

const skyTexture = new DynamicTexture("atmosphere.skyTexture", { width: 4, height: 512 }, scene);
const skyCtx     = skyTexture.getContext();
const skyGradient = skyCtx.createLinearGradient(0, 0, 0, 512);
skyGradient.addColorStop(0, SKY_COLORS[0]);
skyGradient.addColorStop(0.15, SKY_COLORS[1]);
skyGradient.addColorStop(0.3, SKY_COLORS[2]);
skyGradient.addColorStop(0.42, SKY_COLORS[3]);
skyGradient.addColorStop(0.5, SKY_COLORS[4]);
skyGradient.addColorStop(0.5, FOG_COLOR.toHexString());
skyGradient.addColorStop(1, FOG_COLOR.toHexString());
skyCtx.fillStyle = skyGradient;
skyCtx.fillRect(0, 0, 4, 512);
skyTexture.update();
export const skyMaterial = new StandardMaterial("atmosphere.skyMaterial", scene);
skyMaterial.backFaceCulling   = false;
skyMaterial.disableLighting   = true;
skyMaterial.emissiveTexture   = skyTexture;
skyMaterial.fogEnabled        = false;
const sky = MeshBuilder.CreateSphere("atmosphere.sky", { diameter: SKY_SIZE, segments: 16 }, scene);
sky.material         = skyMaterial;
sky.infiniteDistance = true;
sky.isPickable       = false;

export const sun = new DirectionalLight("atmosphere.sun", SUN_DIR, scene);
sun.diffuse   = SUN_COLOR;
sun.specular  = SUN_COLOR;
sun.intensity = SUN_INTENSITY;
const sunMaterial = new StandardMaterial("atmosphere.sunMaterial", scene);
sunMaterial.disableLighting = true;
sunMaterial.emissiveColor   = SUN_DISK_GLOW;
sunMaterial.fogEnabled      = false;
export const sunDisk = MeshBuilder.CreateSphere("atmosphere.sunDisk", { diameter: SUN_DISK_SIZE }, scene);
sunDisk.material   = sunMaterial;
sunDisk.position   = SUN_DIR.scale(-SUN_DISTANCE);
sunDisk.isPickable = false;

light.diffuse     = AMBIENT_SKY;
light.groundColor = AMBIENT_GROUND;
light.specular    = Color3.Black();
light.intensity   = AMBIENT_INTENSITY;

scene.fogMode    = Scene.FOGMODE_EXP2;
scene.fogColor   = FOG_COLOR;
scene.fogDensity = FOG_DENSITY;
scene.clearColor = new Color4(FOG_COLOR.r, FOG_COLOR.g, FOG_COLOR.b, 1);

const pipeline = new DefaultRenderingPipeline("atmosphere.pipeline", true, scene, scene.cameras);
pipeline.fxaaEnabled = true;
pipeline.imageProcessingEnabled = true;
pipeline.imageProcessing.toneMappingEnabled = true;
pipeline.imageProcessing.toneMappingType    = ImageProcessingConfiguration.TONEMAPPING_ACES;
pipeline.imageProcessing.exposure           = EXPOSURE;
pipeline.imageProcessing.contrast           = CONTRAST;
pipeline.bloomEnabled   = true;
pipeline.bloomThreshold = BLOOM_THRESHOLD;
pipeline.bloomWeight    = BLOOM_WEIGHT;
pipeline.bloomKernel    = BLOOM_KERNEL;
pipeline.bloomScale     = BLOOM_SCALE;
