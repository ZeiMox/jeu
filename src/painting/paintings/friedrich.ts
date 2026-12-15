import { Color4, MeshBuilder, ParticleSystem, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { ZONES, WEAPON } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { particlesTexture } from "../particles.ts";
import { equipWeapon, isWeaponEquipped, weaponRoot } from "../weapon.ts";
import { getNearDistance, interactions } from "../game/interactions.ts";
import { createColorShard } from "./color_shard.ts";
import { activeZone, createRandom, createZone, createZoneMaterial } from "./zone.ts";

/*
    Tableau 1 — Le Voyageur contemplant une mer de nuages (Caspar David Friedrich) → vert.
    Tutoriel : on saute de piton en piton au-dessus d'une mer de nuages jusqu'au voyageur, vu de dos,
    qui garde l'éclat vert. Le pistolet à peinture est posé en chemin.
    Une chute dans les nuages ramène au dernier rocher.
 */

/* VARIABLES */
// Configurations
const {
    PEAKS, PEAK_BOTTOM, PEAK_SIDES, ROCK_COLOR, WEAPON_PEAK, TRAVELER_PEAK, TRAVELER_OFFSET,
    TRAVELER_COAT, TRAVELER_SKIN, TRAVELER_HAIR, COAT_TOP, COAT_BOTTOM, COAT_HEIGHT, HEAD_SIZE, SHARD_OFFSET,
    CLOUDS_Y, CLOUDS_SIZE, CLOUDS_COLOR, CLOUDS_GLOW,
    PUFF_CAPACITY, PUFF_RATE, PUFF_AREA, PUFF_COLOR, PUFF_SIZE_MIN, PUFF_SIZE_MAX, PUFF_LIFE_MIN, PUFF_LIFE_MAX, PUFF_DRIFT, PUFF_PREWARM_CYCLES, PUFF_PREWARM_STEP,
    MOUNTAIN_COUNT, MOUNTAIN_RING, MOUNTAIN_SPREAD, MOUNTAIN_HEIGHT_MIN, MOUNTAIN_HEIGHT_MAX, MOUNTAIN_COLOR, SEED
} = ZONES.FRIEDRICH;
const { FLOAT_HEIGHT, PICKUP_DISTANCE, PICKUP_HEIGHT_DIFF, PRIORITY } = WEAPON;
const random = createRandom(SEED);
// Dessus d'un piton (position locale)
function peakTop(index:number):Vector3 {
    const { X, Z, TOP } = PEAKS[index];
    return new Vector3(X, TOP, Z);
}

/* ZONE */
export const friedrichZone = createZone(ZONES.FRIEDRICH);
const root = friedrichZone.root;

/* PITONS */
// Prismes taillés (low-poly) en instances, qui plongent dans les nuages
const peakModel = MeshBuilder.CreateCylinder("friedrich.peak", { diameter:2, height:1, tessellation:PEAK_SIDES }, scene);
peakModel.material  = createZoneMaterial("friedrich.rockMaterial", ROCK_COLOR);
peakModel.isVisible = false;
peakModel.parent    = root;
PEAKS.forEach(({ X, Z, TOP, RADIUS }, i) => {
    const height = TOP - PEAK_BOTTOM;
    const peak = peakModel.createInstance(`friedrich.peak.${i}`);
    peak.position.set(X, TOP - height / 2, Z);
    peak.scaling.set(RADIUS, height, RADIUS);
    peak.rotation.y      = random() * Math.PI;
    peak.checkCollisions = true;
    peak.parent          = root;
});

/* MER DE NUAGES */
// Grand plan clair (on le traverse en tombant) et bouffées de nuages lentes
const clouds = MeshBuilder.CreateGround("friedrich.clouds", { width:CLOUDS_SIZE, height:CLOUDS_SIZE }, scene);
clouds.position.y = CLOUDS_Y;
clouds.material   = createZoneMaterial("friedrich.cloudsMaterial", CLOUDS_COLOR, CLOUDS_GLOW);
clouds.isPickable = false;
clouds.parent     = root;
const puffEmitter = friedrichZone.spawn.clone();
puffEmitter.y = CLOUDS_Y;
const puffs = new ParticleSystem("friedrich.puffs", PUFF_CAPACITY, scene);
puffs.particleTexture = particlesTexture;
puffs.emitter         = puffEmitter;
puffs.minEmitBox      = new Vector3(-PUFF_AREA, 0, -PUFF_AREA);
puffs.maxEmitBox      = new Vector3(PUFF_AREA, 2, PUFF_AREA);
puffs.addColorGradient(0, new Color4(PUFF_COLOR.r, PUFF_COLOR.g, PUFF_COLOR.b, 0));
puffs.addColorGradient(.3, PUFF_COLOR);
puffs.addColorGradient(.7, PUFF_COLOR);
puffs.addColorGradient(1, new Color4(PUFF_COLOR.r, PUFF_COLOR.g, PUFF_COLOR.b, 0));
puffs.minSize      = PUFF_SIZE_MIN;
puffs.maxSize      = PUFF_SIZE_MAX;
puffs.minLifeTime  = PUFF_LIFE_MIN;
puffs.maxLifeTime  = PUFF_LIFE_MAX;
puffs.emitRate     = PUFF_RATE;
puffs.direction1   = PUFF_DRIFT.scale(.5);
puffs.direction2   = PUFF_DRIFT.clone();
puffs.gravity      = Vector3.Zero();
puffs.blendMode    = ParticleSystem.BLENDMODE_STANDARD;
puffs.preWarmCycles     = PUFF_PREWARM_CYCLES;
puffs.preWarmStepOffset = PUFF_PREWARM_STEP;
// Les nuages ne tournent que dans le tableau
friedrichZone.onEnter.push(() => puffs.start());
friedrichZone.onExit.push(() => {
    puffs.stop();
    puffs.reset();
});

/* MONTAGNES */
// Cônes bleutés au loin, à moitié noyés dans la brume
const mountainModel = MeshBuilder.CreateCylinder("friedrich.mountain", { diameterTop:0, diameterBottom:1, height:1, tessellation:6 }, scene);
mountainModel.material   = createZoneMaterial("friedrich.mountainMaterial", MOUNTAIN_COLOR);
mountainModel.isVisible  = false;
mountainModel.isPickable = false;
mountainModel.parent     = root;
for( let i = 0; i < MOUNTAIN_COUNT; i++ ) {
    // Surtout devant le joueur (vers +Z), en arc
    const angle  = (i / (MOUNTAIN_COUNT - 1) - .5) * Math.PI * 1.4;
    const ring   = MOUNTAIN_RING + random() * MOUNTAIN_SPREAD;
    const height = MOUNTAIN_HEIGHT_MIN + random() * (MOUNTAIN_HEIGHT_MAX - MOUNTAIN_HEIGHT_MIN);
    const mountain = mountainModel.createInstance(`friedrich.mountain.${i}`);
    mountain.position.set(Math.sin(angle) * ring, CLOUDS_Y + height / 2, Math.cos(angle) * ring);
    mountain.scaling.set(height * 1.4, height, height * 1.4);
    mountain.isPickable = false;
    mountain.parent     = root;
}

/* VOYAGEUR */
// De dos, face à la mer de nuages : long manteau vert sombre, tête, cheveux au vent
const travelerFeet = peakTop(TRAVELER_PEAK).add(TRAVELER_OFFSET);
const coat = MeshBuilder.CreateCylinder("friedrich.traveler.coat", { diameterTop:COAT_TOP, diameterBottom:COAT_BOTTOM, height:COAT_HEIGHT, tessellation:10 }, scene);
coat.position.copyFrom(travelerFeet).addInPlaceFromFloats(0, COAT_HEIGHT / 2, 0);
coat.material        = createZoneMaterial("friedrich.coatMaterial", TRAVELER_COAT);
coat.checkCollisions = true;
const head = MeshBuilder.CreateSphere("friedrich.traveler.head", { diameter:HEAD_SIZE, segments:10 }, scene);
head.position.copyFrom(travelerFeet).addInPlaceFromFloats(0, COAT_HEIGHT + HEAD_SIZE * .6, 0);
head.material = createZoneMaterial("friedrich.skinMaterial", TRAVELER_SKIN);
const hair = MeshBuilder.CreateSphere("friedrich.traveler.hair", { diameter:HEAD_SIZE * 1.1, segments:10, slice:.6 }, scene);
hair.position.copyFrom(head.position).addInPlaceFromFloats(0, .02, .03);
hair.material = createZoneMaterial("friedrich.hairMaterial", TRAVELER_HAIR);
for( const part of [coat, head, hair] ) part.parent = root;

/* ÉCLAT VERT */
createColorShard(friedrichZone, peakTop(TRAVELER_PEAK).add(SHARD_OFFSET));

/* PISTOLET */
// Posé au-dessus d'un piton, il flotte en tournant jusqu'à ce qu'on le ramasse
const weaponSpot = peakTop(WEAPON_PEAK).addInPlaceFromFloats(0, FLOAT_HEIGHT, 0);
weaponRoot.parent = root;
weaponRoot.position.copyFrom(weaponSpot);
hooksRenderLoop.set('friedrich.weaponFloat', (dt:number) => {
    if( isWeaponEquipped() || activeZone !== friedrichZone ) return;
    weaponRoot.rotation.y += dt;
});
interactions.set('weapon.pickup', {
    label      : "Ramasser le pistolet",
    priority   : PRIORITY,
    getDistance: () => !isWeaponEquipped() && activeZone === friedrichZone
        ? getNearDistance(weaponRoot.getAbsolutePosition(), PICKUP_DISTANCE, PICKUP_HEIGHT_DIFF)
        : null,
    action     : equipWeapon,
});
