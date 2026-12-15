import { Color4, MeshBuilder, ParticleSystem, TransformNode, Vector3 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { MIST_WALL } from "./config.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";
import { getNicheWallX } from "./corridor/corridor.ts";
import { particlesTexture } from "./particles.ts";

/*
    Mur de brume : à pied, le joueur ne peut pas dépasser le dernier arrêt débloqué.
    Une barrière invisible en travers du couloir et une nappe de brume dense, qui avancent ensemble
    quand la progression débloque un nouvel arrêt. Le wagon, lui, la traverse.
 */

/* VARIABLES */
// Configurations
const {
    MOVE_SPEED, HEIGHT, CAPACITY, EMIT_RATE, DEPTH, COLOR, SIZE_MIN, SIZE_MAX, LIFE_MIN, LIFE_MAX, DRIFT,
    PREWARM_CYCLES, PREWARM_STEP
} = MIST_WALL;
// Largeur : tout le couloir, niches comprises
const HALF_WIDTH = getNicheWallX(1);
// Position visée (la brume y glisse doucement)
let targetZ = 0;

/* ROOT */
export const mistWallRoot = new TransformNode("mistWall.root", scene);

/* BARRIÈRE */
// Invisible et solide : le joueur à pied est arrêté, la caméra n'en tient pas compte
const barrier = MeshBuilder.CreateBox("mistWall.barrier", { width:HALF_WIDTH * 2, height:HEIGHT, depth:DEPTH / 2 }, scene);
barrier.position.y      = HEIGHT / 2;
barrier.isVisible       = false;
barrier.parent          = mistWallRoot;
barrier.checkCollisions = true;

/* BRUME */
// Nappe dense de grandes particules, sur toute la largeur du couloir
const emitter = Vector3.Zero();
const mist = new ParticleSystem("mistWall.mist", CAPACITY, scene);
mist.particleTexture = particlesTexture;
mist.emitter         = emitter;
mist.minEmitBox      = new Vector3(-HALF_WIDTH, 0, -DEPTH / 2);
mist.maxEmitBox      = new Vector3(HALF_WIDTH, HEIGHT / 2, DEPTH / 2);
const transparent = new Color4(COLOR.r, COLOR.g, COLOR.b, 0);
mist.addColorGradient(0, transparent);
mist.addColorGradient(.3, COLOR);
mist.addColorGradient(.7, COLOR);
mist.addColorGradient(1, transparent);
mist.minSize      = SIZE_MIN;
mist.maxSize      = SIZE_MAX;
mist.minLifeTime  = LIFE_MIN;
mist.maxLifeTime  = LIFE_MAX;
mist.emitRate     = EMIT_RATE;
mist.direction1   = DRIFT.negate();
mist.direction2   = DRIFT.clone();
mist.minEmitPower = 1;
mist.maxEmitPower = 1;
mist.gravity      = Vector3.Zero();
mist.blendMode    = ParticleSystem.BLENDMODE_STANDARD;
mist.preWarmCycles     = PREWARM_CYCLES;
mist.preWarmStepOffset = PREWARM_STEP;
mist.start();

/* MISE À JOUR */
// La brume glisse vers sa nouvelle position
hooksRenderLoop.set('mistWall.move', (dt:number) => {
    const z = mistWallRoot.position.z;
    if( z === targetZ ) return;
    const step = MOVE_SPEED * dt;
    mistWallRoot.position.z = Math.abs(targetZ - z) <= step ? targetZ : z + Math.sign(targetZ - z) * step;
    emitter.z = mistWallRoot.position.z;
});

/* CONTRÔLES */
// Nouvelle position du mur (instant = sans glisser, au lancement)
export function setMistWallZ(z:number, instant:boolean = false):void {
    targetZ = z;
    if( instant ) {
        mistWallRoot.position.z = z;
        emitter.z = z;
    }
}
// Brume visible (dans le couloir) ou coupée (dans un tableau, le couloir est désactivé)
export function startMistWall():void {
    mist.start();
}
export function stopMistWall():void {
    mist.stop();
    mist.reset();
}
