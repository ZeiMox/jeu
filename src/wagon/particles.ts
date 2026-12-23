import { DynamicTexture, Mesh, ParticleSystem, Vector3 } from "@babylonjs/core";
import { PARTICLES, RAILS, WAGON } from "./config.ts";
import { scene } from "./base.ts";
import { wagonRoot } from "./wagon.ts";

const { DEPTH } = WAGON;
const { GAUGE } = RAILS;
const { TEXTURE_SIZE, EMITTER_Y, SPARKS, DUST } = PARTICLES;

const particlesTexture = new DynamicTexture("particles.texture", TEXTURE_SIZE, scene);
const ctx              = particlesTexture.getContext();
const half             = TEXTURE_SIZE / 2;
const gradient         = ctx.createRadialGradient(half, half, 0, half, half, half);
gradient.addColorStop(0, "rgba(255,255,255,1)");
gradient.addColorStop(1, "rgba(255,255,255,0)");
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
particlesTexture.update();

function createEmitter(name: string,side:number):Mesh {
    const emitter    = new Mesh(name, scene);
    emitter.parent   = wagonRoot;
    emitter.position = new Vector3(side * GAUGE, EMITTER_Y, -DEPTH / 2);
    return emitter;
}
function createSparks(side: number): ParticleSystem {
    const system           = new ParticleSystem(`particles.sparks.${side}`, SPARKS.CAPACITY, scene);
    system.particleTexture = particlesTexture;
    system.emitter         = createEmitter(`particles.sparks.emitter.${side}`, side);

    system.minEmitBox = new Vector3(-SPARKS.EMIT_BOX, 0, -SPARKS.EMIT_BOX);
    system.maxEmitBox = new Vector3(SPARKS.EMIT_BOX, 0, SPARKS.EMIT_BOX);

    system.color1    = SPARKS.COLOR1;
    system.color2    = SPARKS.COLOR2;
    system.colorDead = SPARKS.COLOR_DEAD;
    system.minSize   = SPARKS.SIZE_MIN;
    system.maxSize   = SPARKS.SIZE_MAX;

    system.minLifeTime = SPARKS.LIFE_MIN;
    system.maxLifeTime = SPARKS.LIFE_MAX;
    system.emitRate    = SPARKS.EMIT_RATE;

    system.direction1   = SPARKS.DIRECTION1;
    system.direction2   = SPARKS.DIRECTION2;
    system.minEmitPower = SPARKS.POWER_MIN;
    system.maxEmitPower = SPARKS.POWER_MAX;
    system.gravity      = SPARKS.GRAVITY;

    system.blendMode = ParticleSystem.BLENDMODE_ADD;
    return system;
}
function createDust(side: number): ParticleSystem {
    const system           = new ParticleSystem(`particles.dust.${side}`, DUST.CAPACITY, scene);
    system.particleTexture = particlesTexture;
    system.emitter         = createEmitter(`particles.dust.emitter.${side}`, side);

    system.minEmitBox = new Vector3(-DUST.EMIT_BOX_X, 0, -DUST.EMIT_BOX_Z);
    system.maxEmitBox = new Vector3(DUST.EMIT_BOX_X, 0, DUST.EMIT_BOX_Z);

    system.color1    = DUST.COLOR1;
    system.color2    = DUST.COLOR2;
    system.colorDead = DUST.COLOR_DEAD;
    system.minSize   = DUST.SIZE_MIN;
    system.maxSize   = DUST.SIZE_MAX;
    system.addSizeGradient(0, DUST.SIZE_START);
    system.addSizeGradient(1, DUST.SIZE_END);

    system.minLifeTime = DUST.LIFE_MIN;
    system.maxLifeTime = DUST.LIFE_MAX;
    system.emitRate    = DUST.EMIT_RATE;

    system.direction1   = DUST.DIRECTION1;
    system.direction2   = DUST.DIRECTION2;
    system.minEmitPower = DUST.POWER_MIN;
    system.maxEmitPower = DUST.POWER_MAX;
    system.gravity      = DUST.GRAVITY;

    system.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    return system;
}

const systems: ParticleSystem[] = [];
for (const side of [-1, 1]) {
    systems.push(createSparks(side));
    systems.push(createDust(side));
}

export function startParticles(): void {
    for (const system of systems) {
        if( !system.isStarted() ) system.start();
    }
}
export function stopParticles(): void {
    for (const system of systems) {
        if( system.isStarted() ) system.stop();
    }
}
