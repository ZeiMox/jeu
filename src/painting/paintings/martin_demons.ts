import {
    type AbstractMesh, Color3, Color4, type InstancedMesh, type Mesh, MeshBuilder, ParticleSystem, TransformNode, Vector3
} from "@babylonjs/core";
import { scene } from "../base.ts";
import { ZONES } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { particlesTexture } from "../particles.ts";
import { getPlayerPosition, pushPlayer } from "../player.ts";
import { createRandom, createZoneMaterial } from "./zone.ts";

/*
    Diablotins du Pandémonium : ils guettent sur les terrasses du palais, le long de l'ascension.
    Corps sombre, cornes, yeux de braise, ailes de chauve-souris qui battent. Ils flottent à leur place ;
    quand le joueur passe près d'eux, ils foncent sur lui et le repoussent au contact (pas de points de vie),
    puis se replient un instant. Deux tirs de peinture abattent un diablotin : il se recroqueville et tombe en braises.
    Le root est rattaché à la zone de Martin (paintings/martin.ts), qui les place avec addDemon : positions locales.
 */

/* TYPES */
type Demon = {
    root    : TransformNode,
    parts   : InstancedMesh[],
    wings   : TransformNode[],
    home    : Vector3,
    phase   : number,
    hits    : number,
    cooldown: number,   // Repli après un contact
    pulse   : number,   // Gonflement après un tir
    dying   : number,   // Temps depuis la mort (-1 : vivant)
    attacking: boolean, // Il fonce sur le joueur
};

/* VARIABLES */
// Configurations
const {
    HITS, BOB, BOB_SPEED, AGGRO, LEASH, SPEED, TOUCH, PUSH, PUSH_UP, COOLDOWN, HIT_PULSE,
    DEATH_TIME, SIZE, FLAP_SPEED, FLAP_ANGLE, BODY_COLOR, BODY_GLOW, WING_COLOR, HORN_COLOR, EYE_GLOW, BURST, BURST_COLOR
} = ZONES.MARTIN.DEMON;
const random = createRandom(ZONES.MARTIN.SEED + 1);
// Décalage d'un pas d'ondulation (place qui ondule)
const bobOffset = new Vector3();
// Démons et temps écoulé
const demons:Demon[] = [];
let time = 0;

/* ROOT */
export const demonsRoot = new TransformNode("demons.root", scene);

/* MODÈLES DES PIÈCES */
// Chaque pièce est un modèle invisible ; chaque démon en porte des instances (un démon regarde vers +Z)
const bodyMaterial = createZoneMaterial("demons.bodyMaterial", BODY_COLOR, BODY_GLOW);
const wingMaterial = createZoneMaterial("demons.wingMaterial", WING_COLOR, BODY_GLOW);
wingMaterial.backFaceCulling = false;
const hornMaterial = createZoneMaterial("demons.hornMaterial", HORN_COLOR);
const eyeMaterial  = createZoneMaterial("demons.eyeMaterial", Color3.Black(), EYE_GLOW);
eyeMaterial.disableLighting = true;
function model(mesh:Mesh, material:typeof bodyMaterial):Mesh {
    mesh.material  = material;
    mesh.isVisible = false;
    mesh.parent    = demonsRoot;
    return mesh;
}
const torsoModel = model(MeshBuilder.CreateSphere("demons.torso", { diameter:1, segments:8 }, scene), bodyMaterial);
const headModel  = model(MeshBuilder.CreateSphere("demons.head", { diameter:.45, segments:8 }, scene), bodyMaterial);
const hornModel  = model(MeshBuilder.CreateCylinder("demons.horn", { diameterTop:0, diameterBottom:.12, height:.38, tessellation:6 }, scene), hornMaterial);
const eyeModel   = model(MeshBuilder.CreateSphere("demons.eye", { diameter:.09, segments:4 }, scene), eyeMaterial);
const armModel   = model(MeshBuilder.CreateCylinder("demons.arm", { diameterTop:.12, diameterBottom:.05, height:.65, tessellation:6 }, scene), bodyMaterial);
// Aile : triangle (posé à plat et étiré sur chaque démon)
const wingModel = model(MeshBuilder.CreateDisc("demons.wing", { radius:.8, tessellation:3 }, scene), wingMaterial);

/* GÉNÉRATION */
// Une pièce d'un démon : instance du modèle, posée dans son repère
function part(source:Mesh, demon:TransformNode, position:Vector3, rotation = Vector3.Zero(), scaling = Vector3.One()):InstancedMesh {
    const instance = source.createInstance(`${demon.name}.${source.name.split(".")[1]}`);
    instance.parent = demon;
    instance.position.copyFrom(position);
    instance.rotation.copyFrom(rotation);
    instance.scaling.copyFrom(scaling);
    return instance;
}
// Un diablotin à sa place (repère de la zone) ; renvoie son numéro
export function addDemon(home:Vector3):number {
    const i = demons.length;
    const root = new TransformNode(`demons.${i}`, scene);
    root.parent = demonsRoot;
    const parts = [
        part(torsoModel, root, Vector3.Zero(), Vector3.Zero(), new Vector3(.7, 1, .55)),
        part(headModel, root, new Vector3(0, .68, .05)),
        part(hornModel, root, new Vector3(-.13, .95, 0), new Vector3(0, 0, .45)),
        part(hornModel, root, new Vector3(.13, .95, 0), new Vector3(0, 0, -.45)),
        part(eyeModel, root, new Vector3(-.09, .72, .24)),
        part(eyeModel, root, new Vector3(.09, .72, .24)),
        part(armModel, root, new Vector3(-.38, .05, .12), new Vector3(-.5, 0, -.45)),
        part(armModel, root, new Vector3(.38, .05, .12), new Vector3(-.5, 0, .45)),
    ];
    // Ailes sur des pivots aux épaules : à plat (plan XZ), étirées vers l'extérieur
    const wings = [-1, 1].map(side => {
        const pivot = new TransformNode(`demons.${i}.wingPivot`, scene);
        pivot.parent = root;
        pivot.position.set(side * .25, .3, -.18);
        parts.push(part(wingModel, pivot, new Vector3(side * .75, 0, -.1), new Vector3(Math.PI / 2, 0, 0), new Vector3(1.3, .9, 1)));
        return pivot;
    });
    root.position.copyFrom(home);
    root.scaling.setAll(SIZE);
    demons.push({ root, parts, wings, home:home.clone(), phase:random() * Math.PI * 2, hits:0, cooldown:0, pulse:0, dying:-1, attacking:false });
    return i;
}
// À chaque entrée dans le tableau, tous reviennent à leur place, vivants
export function resetDemons():void {
    for( const demon of demons ) {
        demon.root.setEnabled(true);
        demon.root.position.copyFrom(demon.home);
        demon.root.scaling.setAll(SIZE);
        Object.assign(demon, { hits:0, cooldown:0, pulse:0, dying:-1, attacking:false });
    }
}

/* BRAISES DE MORT */
// Un seul système, émis à la demande là où un démon meurt
const burstEmitter = Vector3.Zero();
const burst = new ParticleSystem("demons.burst", BURST * 2, scene);
burst.particleTexture = particlesTexture;
burst.emitter         = burstEmitter;
burst.emitRate        = 0;
burst.color1          = BURST_COLOR;
burst.color2          = new Color4(BURST_COLOR.r * .3, 0, 0, 1);
burst.colorDead       = new Color4(0, 0, 0, 0);
burst.minSize         = .1;
burst.maxSize         = .35;
burst.minLifeTime     = .6;
burst.maxLifeTime     = 1.4;
burst.minEmitPower    = 1;
burst.maxEmitPower    = 4;
burst.direction1      = new Vector3(-1, -.2, -1);
burst.direction2      = new Vector3(1, 1.5, 1);
burst.gravity         = new Vector3(0, -3, 0);
burst.blendMode       = ParticleSystem.BLENDMODE_ADD;
burst.start();

/* MISE À JOUR */
// Vol, attaque, repli, battement d'ailes, mort
const toTarget = Vector3.Zero();
hooksRenderLoop.set('demons.fly', (dt:number) => {
    if( !demonsRoot.isEnabled() ) return;
    time += dt;
    // Joueur dans le repère de la zone ; poitrine un peu au-dessus des pieds
    const player = getPlayerPosition().subtract(demonsRoot.getAbsolutePosition()).addInPlaceFromFloats(0, 1, 0);
    for( const demon of demons ) {
        const { root } = demon;
        // Mort : il se recroqueville et tombe, puis disparaît
        if( demon.dying >= 0 ) {
            demon.dying += dt;
            root.scaling.setAll(SIZE * Math.max(1 - demon.dying / DEATH_TIME, 0));
            root.position.y -= dt * 2;
            if( demon.dying >= DEATH_TIME ) root.setEnabled(false);
            continue;
        }
        demon.cooldown = Math.max(demon.cooldown - dt, 0);
        demon.pulse    = Math.max(demon.pulse - dt, 0);
        // Cible : le joueur s'il passe près de sa place (et pas en repli), sinon sa place qui ondule
        const attacking = demon.cooldown === 0 && Vector3.Distance(player, demon.home) < AGGRO
            && Vector3.Distance(root.position, demon.home) < LEASH;
        bobOffset.set(Math.sin(time * BOB_SPEED * .7 + demon.phase), Math.sin(time * BOB_SPEED + demon.phase), 0).scaleInPlace(BOB);
        demon.attacking = attacking;
        const target = attacking ? player : demon.home.add(bobOffset);
        target.subtractToRef(root.position, toTarget);
        const distance = toTarget.length();
        if( distance > 1e-3 ) root.position.addInPlace(toTarget.scale(Math.min(SPEED * dt, distance) / distance));
        // Il regarde le joueur quand il attaque, sinon vers l'avant du palais (-Z)
        const look = attacking ? toTarget : new Vector3(0, 0, -1);
        root.rotation.y = Math.atan2(look.x, look.z);
        // Contact : le joueur est repoussé, le démon se replie
        if( attacking && distance < TOUCH ) {
            const away = player.subtract(root.position);
            away.y = 0;
            away.normalize().scaleInPlace(PUSH);
            pushPlayer(new Vector3(away.x, PUSH_UP, away.z));
            demon.cooldown = COOLDOWN;
        }
        // Battement d'ailes, gonflement quand il est touché
        const flap = Math.sin(time * FLAP_SPEED + demon.phase) * FLAP_ANGLE;
        demon.wings[0].rotation.z = flap;
        demon.wings[1].rotation.z = -flap;
        root.scaling.setAll(SIZE * (1 + demon.pulse / HIT_PULSE * .35));
    }
});

/* CONTRÔLES */
// Un tir de peinture touche une pièce d'un diablotin : au bout de HITS tirs, il meurt
export function hitDemon(mesh:AbstractMesh):void {
    const demon = demons.find(entry => entry.dying < 0 && entry.parts.includes(mesh as InstancedMesh));
    if( !demon ) return;
    demon.hits++;
    demon.pulse    = HIT_PULSE;
    demon.cooldown = COOLDOWN; // Touché : il recule
    if( demon.hits >= HITS ) {
        demon.dying = 0;
        burstEmitter.copyFrom(demon.root.getAbsolutePosition());
        burst.manualEmitCount = BURST;
    }
}
// Ce diablotin est-il abattu ?
export function isDemonDown(index:number):boolean {
    return demons[index].dying >= 0;
}
// Un diablotin fonce-t-il sur le joueur ? (aide du HUD)
export function isDemonAttacking():boolean {
    return demons.some(demon => demon.dying < 0 && demon.attacking);
}
