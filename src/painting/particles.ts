import { Color4, DynamicTexture, ParticleSystem, Vector3 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { PARTICLES } from "./config.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";
import { getPlayerPosition } from "./player.ts";

const { TEXTURE_SIZE, GROUND_MIST } = PARTICLES;

//texture partagé
export const particlesTexture = new DynamicTexture("particles.texture", TEXTURE_SIZE, scene);
const ctx      = particlesTexture.getContext();
const half     = TEXTURE_SIZE / 2;
const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
gradient.addColorStop(0, "rgba(255,255,255,1)");
gradient.addColorStop(1, "rgba(255,255,255,0)");
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
particlesTexture.update();
//brume au sol
const mistEmitter = Vector3.Zero();
export const groundMist = new ParticleSystem("particles.groundMist", GROUND_MIST.CAPACITY, scene);
groundMist.particleTexture = particlesTexture;
groundMist.emitter         = mistEmitter;
groundMist.minEmitBox      = GROUND_MIST.BOX_MIN;
groundMist.maxEmitBox      = GROUND_MIST.BOX_MAX;
//le brume apparait et disparait en fondu 
const transparent = new Color4(GROUND_MIST.COLOR.r, GROUND_MIST.COLOR.g, GROUND_MIST.COLOR.b, 0);
//taille et durée de vie et mouvement de la brume
groundMist.addColorGradient(0, transparent);
groundMist.addColorGradient(.3, GROUND_MIST.COLOR);
groundMist.addColorGradient(.7, GROUND_MIST.COLOR);
groundMist.addColorGradient(1, transparent);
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
groundMist.preWarmCycles     = GROUND_MIST.PREWARM_CYCLES;
groundMist.preWarmStepOffset = GROUND_MIST.PREWARM_STEP;
groundMist.start();
//la brume suit le joueur
hooksRenderLoop.set('particles.groundMistFollow', () => {
    mistEmitter.set(0, 0, getPlayerPosition().z);
});
//démarre ou arreter la brume
let groundMistOn = groundMist.isStarted();
export function startGroundMist():void {
    if( groundMistOn ) return;
    groundMist.start();
    groundMistOn = true;
}
export function stopGroundMist():void {
    if( !groundMistOn ) return;
    groundMist.stop();
    groundMist.reset();
    groundMistOn = false;
}
