import {
    Color3, Color4, DynamicTexture, Mesh, MeshBuilder, ParticleSystem, StandardMaterial, Vector3
} from "@babylonjs/core";
import { scene } from "../base.ts";
import { ZONES, WEAPON } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { particlesTexture } from "../particles.ts";
import { getPlayerPosition } from "../player.ts";
import { equipWeapon, hasFiredWeapon, isWeaponEquipped, weaponRoot } from "../weapon.ts";
import { hudMessages } from "../hud.ts";
import { getNearDistance, interactions } from "../game/interactions.ts";
import { createColorShard } from "./color_shard.ts";
import { createPaintedRock } from "./painted_rock.ts";
import { createSky } from "./sky.ts";
import { travelerRoot } from "./friedrich_traveler.ts";
import { activeZone, createRandom, createZone, createZoneMaterial } from "./zone.ts";

/*
    Tableau 1 — Le Voyageur contemplant une mer de nuages (Caspar David Friedrich) → vert.
    Tutoriel : on saute de piton en piton au-dessus d'une mer de nuages jusqu'au voyageur, vu de dos,
    qui garde l'éclat vert. Le pistolet à peinture est posé en chemin.
    Décor : rochers facettés aux strates brun-rouge, mer de nuages en couches qui dérivent, rochers et sapins
    au loin, chaînes de montagnes pâles, ciel peint. Une chute dans les nuages ramène au dernier rocher.
 */

/* VARIABLES */
// Configurations
const {
    PEAKS, PEAK_BOTTOM, PEAK_FLARE, ROCK, DECOR_ROCKS, TREE, WEAPON_PEAK, TRAVELER_PEAK, TRAVELER_OFFSET, SHARD_OFFSET,
    CLOUDS_Y, CLOUDS_SIZE, CLOUDS_COLOR, CLOUDS_GLOW, CLOUD_LAYERS, CLOUD_TEXTURE, CLOUD_BLOBS, CLOUD_COLOR,
    PUFF_CAPACITY, PUFF_RATE, PUFF_AREA, PUFF_COLOR, PUFF_SIZE_MIN, PUFF_SIZE_MAX, PUFF_LIFE_MIN, PUFF_LIFE_MAX, PUFF_DRIFT, PUFF_PREWARM_CYCLES, PUFF_PREWARM_STEP,
    SKY, RIDGES, RIDGE_SEGMENTS, TUTORIAL, SEED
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

/* MATÉRIAUX */
// Rochers : couleurs portées par les sommets (strates, mousse)
const rockMaterial = createZoneMaterial("friedrich.rockMaterial", Color3.White());
const rockOptions = (radiusTop:number, radiusBottom:number, height:number) => ({
    radiusTop, radiusBottom, height, sides:ROCK.SIDES, rings:ROCK.RINGS, jitter:ROCK.JITTER,
    dark:ROCK.DARK, light:ROCK.LIGHT, moss:ROCK.MOSS, strata:ROCK.STRATA, random,
});

/* PITONS */
// Chaque piton : un rocher peint unique, qui sert aussi de collision (forme exacte, dessus plat)
PEAKS.forEach(({ X, Z, TOP, RADIUS }, i) => {
    const rock = createPaintedRock(`friedrich.peak.${i}`, rockOptions(RADIUS, RADIUS * PEAK_FLARE, TOP - PEAK_BOTTOM));
    rock.position.set(X, TOP, Z);
    rock.material        = rockMaterial;
    rock.checkCollisions = true;
    rock.parent          = root;
});

/* ROCHERS ET SAPINS AU LOIN */
// Quelques formes de rochers, instanciées tout autour du parcours en laissant le chemin dégagé
const decorModels = Array.from({ length:DECOR_ROCKS.VARIANTS }, (_, i) => {
    const model = createPaintedRock(`friedrich.decorRock.${i}`, rockOptions(1, 1.5 + random() * .5, 1));
    model.material   = rockMaterial;
    model.isVisible  = false;
    model.isPickable = false;
    model.parent     = root;
    return model;
});
// Sapin : cône sombre + tronc, fusionnés en un seul modèle instancié
const treeTop = MeshBuilder.CreateCylinder("friedrich.treeTop", { height:TREE.HEIGHT, diameterTop:0, diameterBottom:TREE.RADIUS * 2, tessellation:6 }, scene);
treeTop.position.y = TREE.TRUNK + TREE.HEIGHT / 2;
treeTop.material   = createZoneMaterial("friedrich.treeMaterial", TREE.COLOR);
const trunk = MeshBuilder.CreateCylinder("friedrich.trunk", { height:TREE.TRUNK, diameter:TREE.RADIUS * .35, tessellation:5 }, scene);
trunk.position.y = TREE.TRUNK / 2;
trunk.material   = createZoneMaterial("friedrich.trunkMaterial", TREE.TRUNK_COLOR);
const treeModel = Mesh.MergeMeshes([treeTop, trunk], true, true, undefined, false, true)!;
treeModel.name = "friedrich.tree";
treeModel.isVisible  = false;
treeModel.isPickable = false;
treeModel.parent     = root;
// Placement : en anneau, hors du couloir du parcours
for( let placed = 0, tries = 0; placed < DECOR_ROCKS.COUNT && tries < DECOR_ROCKS.COUNT * 20; tries++ ) {
    const angle = random() * Math.PI * 2;
    const ring = DECOR_ROCKS.RING_MIN + random() * (DECOR_ROCKS.RING_MAX - DECOR_ROCKS.RING_MIN);
    const x = Math.sin(angle) * ring;
    const z = Math.cos(angle) * ring;
    const [zMin, zMax] = DECOR_ROCKS.CLEAR_Z;
    if( Math.abs(x) < DECOR_ROCKS.CLEAR_X && z > zMin && z < zMax ) continue;
    const height = DECOR_ROCKS.HEIGHT_MIN + random() * (DECOR_ROCKS.HEIGHT_MAX - DECOR_ROCKS.HEIGHT_MIN);
    const width = DECOR_ROCKS.WIDTH_MIN + random() * (DECOR_ROCKS.WIDTH_MAX - DECOR_ROCKS.WIDTH_MIN);
    const top = CLOUDS_Y + height;
    const rock = decorModels[placed % decorModels.length].createInstance(`friedrich.decorRock.${placed}`);
    // Le modèle va de 0 à -1 : on l'étire jusque sous les nuages
    rock.position.set(x, top, z);
    rock.scaling.set(width, height + 6, width);
    rock.rotation.y = random() * Math.PI * 2;
    rock.isPickable = false;
    rock.parent     = root;
    // Quelques sapins sur le dessus
    if( random() < DECOR_ROCKS.TREE_RATE ) {
        const count = 1 + Math.floor(random() * DECOR_ROCKS.TREES_MAX);
        for( let t = 0; t < count; t++ ) {
            const tree = treeModel.createInstance(`friedrich.tree.${placed}.${t}`);
            const a = random() * Math.PI * 2;
            const r = random() * width * .6;
            tree.position.set(x + Math.cos(a) * r, top - .05, z + Math.sin(a) * r);
            tree.scaling.setAll(.7 + random() * .8);
            tree.isPickable = false;
            tree.parent     = root;
        }
    }
    placed++;
}
/* MER DE NUAGES */
// Plan clair (on le traverse en tombant)
const clouds = MeshBuilder.CreateGround("friedrich.clouds", { width:CLOUDS_SIZE, height:CLOUDS_SIZE }, scene);
clouds.position.y = CLOUDS_Y;
clouds.material   = createZoneMaterial("friedrich.cloudsMaterial", CLOUDS_COLOR, CLOUDS_GLOW);
clouds.isPickable = false;
clouds.parent     = root;
// Texture de nuages : taches blanches floues, raccordées sur les bords (elle se répète).
// Les mêmes taches pour toutes les couches, chacune avec sa propre texture (répétition et défilement propres).
const cloudBlobs = Array.from({ length:CLOUD_BLOBS }, () => ({
    x: random() * CLOUD_TEXTURE,
    y: random() * CLOUD_TEXTURE,
    radius: CLOUD_TEXTURE * (.04 + random() * .1),
}));
function createCloudTexture(name:string):DynamicTexture {
    const texture = new DynamicTexture(name, CLOUD_TEXTURE, scene, true);
    const context = texture.getContext() as CanvasRenderingContext2D;
    context.clearRect(0, 0, CLOUD_TEXTURE, CLOUD_TEXTURE);
    for( const { x, y, radius } of cloudBlobs ) {
        for( const dx of [-CLOUD_TEXTURE, 0, CLOUD_TEXTURE] ) for( const dy of [-CLOUD_TEXTURE, 0, CLOUD_TEXTURE] ) {
            const gradient = context.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, radius);
            gradient.addColorStop(0, "rgba(255, 255, 255, .85)");
            gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
            context.fillStyle = gradient;
            context.fillRect(x + dx - radius, y + dy - radius, radius * 2, radius * 2);
        }
    }
    texture.hasAlpha = true;
    texture.update();
    return texture;
}
// Couches qui dérivent à des vitesses différentes : la mer de nuages bouge
const cloudLayers = CLOUD_LAYERS.map(({ Y, ALPHA, SPEED, TILES }, i) => {
    const texture = createCloudTexture(`friedrich.cloudLayer.${i}.texture`);
    texture.uScale = texture.vScale = TILES;
    const material = new StandardMaterial(`friedrich.cloudLayer.${i}.material`, scene);
    material.diffuseTexture            = texture;
    material.useAlphaFromDiffuseTexture = true;
    material.diffuseColor  = CLOUD_COLOR;
    material.emissiveColor = CLOUD_COLOR.scale(.75);
    material.specularColor = Color3.Black();
    material.alpha         = ALPHA;
    material.backFaceCulling = false;
    const layer = MeshBuilder.CreateGround(`friedrich.cloudLayer.${i}`, { width:CLOUDS_SIZE, height:CLOUDS_SIZE }, scene);
    layer.position.y = CLOUDS_Y + Y;
    layer.material   = material;
    layer.isPickable = false;
    layer.parent     = root;
    return { texture, speed:SPEED };
});
// Bouffées de nuages lentes (particules)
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
hooksRenderLoop.set('friedrich.clouds', (dt:number) => {
    if( activeZone !== friedrichZone ) return;
    for( const { texture, speed } of cloudLayers ) {
        texture.uOffset += speed.x * dt;
        texture.vOffset += speed.y * dt;
    }
});

/* CIEL */
createSky("friedrich.sky", root, {
    diameter:SKY.DIAMETER, top:SKY.TOP, middle:SKY.MIDDLE, horizon:SKY.HORIZON,
    streaks:SKY.STREAKS, streakColor:SKY.STREAK_COLOR, textureSize:SKY.TEXTURE, random,
});

/* MONTAGNES */
// Chaînes en anneau : silhouette bruitée (somme de sinus) + un grand sommet marqué.
// Couleurs déjà « brumeuses » : elles ignorent le brouillard (sinon on ne les verrait plus).
RIDGES.forEach(({ DISTANCE, HEIGHT_MIN, HEIGHT_MAX, COLOR, BUMP_ANGLE, BUMP_HEIGHT, BUMP_WIDTH }, r) => {
    const phases = [random(), random(), random()].map(p => p * Math.PI * 2);
    const bottom:Vector3[] = [];
    const top:Vector3[]    = [];
    for( let s = 0; s <= RIDGE_SEGMENTS; s++ ) {
        const angle = s / RIDGE_SEGMENTS * Math.PI * 2;
        const wave = (Math.sin(angle * 3 + phases[0]) * .5 + Math.sin(angle * 7 + phases[1]) * .3 + Math.sin(angle * 17 + phases[2]) * .2 + 1) / 2;
        const bumpDistance = Math.atan2(Math.sin(angle - BUMP_ANGLE), Math.cos(angle - BUMP_ANGLE));
        const bump = BUMP_HEIGHT * Math.exp(-(bumpDistance * bumpDistance) / (BUMP_WIDTH * BUMP_WIDTH));
        const height = HEIGHT_MIN + wave * (HEIGHT_MAX - HEIGHT_MIN) + bump;
        const x = Math.sin(angle) * DISTANCE;
        const z = Math.cos(angle) * DISTANCE;
        bottom.push(new Vector3(x, CLOUDS_Y - 2, z));
        top.push(new Vector3(x, CLOUDS_Y + height, z));
    }
    const ridge = MeshBuilder.CreateRibbon(`friedrich.ridge.${r}`, { pathArray:[bottom, top], sideOrientation:2 }, scene);
    const material = createZoneMaterial(`friedrich.ridgeMaterial.${r}`, Color3.Black(), COLOR);
    material.disableLighting = true;  // Couleur plate, exactement celle de la config
    material.fogEnabled      = false;
    ridge.material   = material;
    ridge.isPickable = false;
    ridge.parent     = root;
});

/* VOYAGEUR */
// De dos, face à la mer de nuages, sur le dernier piton
travelerRoot.parent = root;
travelerRoot.position.copyFrom(peakTop(TRAVELER_PEAK).add(TRAVELER_OFFSET));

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

/* TUTORIEL */
// Messages du HUD : se déplacer à l'arrivée, sauter au bord du premier rocher, tirer une fois armé
let timeInZone = 0;
let jumped = false;
friedrichZone.onEnter.push(() => timeInZone = 0);
hooksRenderLoop.set('friedrich.tutorial', (dt:number) => {
    if( activeZone !== friedrichZone ) return;
    timeInZone += dt;
    // Arrivé sur le deuxième piton : le saut est compris
    const local = getPlayerPosition().subtract(root.position);
    if( local.z > PEAKS[1].Z - PEAKS[1].RADIUS && local.y > PEAKS[1].TOP - .5 ) jumped = true;
});
hudMessages.set('friedrich.tutorial', () => {
    if( activeZone !== friedrichZone ) return null;
    if( isWeaponEquipped() && !hasFiredWeapon() ) return "[Clic] Tirer de la peinture";
    if( jumped ) return null;
    const z = getPlayerPosition().z - root.position.z;
    const [zMin, zMax] = TUTORIAL.JUMP_ZONE;
    if( z > zMin && z < zMax ) return "[Espace] Sauter";
    if( timeInZone < TUTORIAL.MOVE_TIME ) return "[ZQSD] Avancer · [Souris] Regarder";
    return null;
});
