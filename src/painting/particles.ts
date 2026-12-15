import { Color4, DynamicTexture, ParticleSystem, Vector3 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { PARTICLES } from "./config.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";
import { getPlayerPosition } from "./player.ts";

/*
    Systèmes de particules du couloir.
    Nappe de brume au sol : grandes particules lentes et très transparentes, qui apparaissent
    autour du joueur (dans l'axe de la nef) et restent sur place dans le monde.
 */

/* VARIABLES */
// Configurations
const { TEXTURE_SIZE, GROUND_MIST } = PARTICLES;

/* TEXTURE */
// Un disque flou dessiné dans un canvas, pas besoin d'image externe (repris du cours)
export const particlesTexture = new DynamicTexture("particles.texture", TEXTURE_SIZE, scene);
const ctx      = particlesTexture.getContext();
const half     = TEXTURE_SIZE / 2;
const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
gradient.addColorStop(0, "rgba(255,255,255,1)");
gradient.addColorStop(1, "rgba(255,255,255,0)");
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
particlesTexture.update();

/* BRUME AU SOL */
// Émetteur : un point qui suit le joueur le long de la nef
const mistEmitter = Vector3.Zero();
export const groundMist = new ParticleSystem("particles.groundMist", GROUND_MIST.CAPACITY, scene);
groundMist.particleTexture = particlesTexture;
groundMist.emitter         = mistEmitter;
groundMist.minEmitBox      = GROUND_MIST.BOX_MIN;
groundMist.maxEmitBox      = GROUND_MIST.BOX_MAX;
// Apparition et disparition en fondu
const transparent = new Color4(GROUND_MIST.COLOR.r, GROUND_MIST.COLOR.g, GROUND_MIST.COLOR.b, 0);
groundMist.addColorGradient(0, transparent);
groundMist.addColorGradient(.3, GROUND_MIST.COLOR);
groundMist.addColorGradient(.7, GROUND_MIST.COLOR);
groundMist.addColorGradient(1, transparent);
// Grandes, lentes, longues à mourir
groundMist.minSize      = GROUND_MIST.SIZE_MIN;
groundMist.maxSize      = GROUND_MIST.SIZE_MAX;
groundMist.minLifeTime  = GROUND_MIST.LIFE_MIN;
groundMist.maxLifeTime  = GROUND_MIST.LIFE_MAX;
groundMist.emitRate     = GROUND_MIST.EMIT_RATE;
groundMist.direction1   = GROUND_MIST.DIRECTION1;
groundMist.direction2   = GROUND_MIST.DIRECTION2;
groundMist.minEmitPower = GROUND_MIST.POWER_MIN;
groundMist.maxEmitPower = GROUND_MIST.POWER_MAX;
groundMist.gravity      = Vector3.Zero();
groundMist.blendMode    = ParticleSystem.BLENDMODE_STANDARD;
// Déjà présente au lancement
groundMist.preWarmCycles     = GROUND_MIST.PREWARM_CYCLES;
groundMist.preWarmStepOffset = GROUND_MIST.PREWARM_STEP;
groundMist.start();

/* MISE À JOUR */
// L'émetteur avance avec le joueur (x reste au centre de la nef)
hooksRenderLoop.set('particles.groundMistFollow', () => {
    mistEmitter.set(0, 0, getPlayerPosition().z);
});

/* CONTRÔLES */
// État tenu ici : isStarted() du système de particules reste vrai après stop()
let groundMistOn = groundMist.isStarted();
export function startGroundMist():void {
    if( groundMistOn ) return;
    groundMist.start();
    groundMistOn = true;
}
export function stopGroundMist():void {
    if( !groundMistOn ) return;
    groundMist.stop();
    groundMist.reset(); // Plus aucune particule en vol
    groundMistOn = false;
}
