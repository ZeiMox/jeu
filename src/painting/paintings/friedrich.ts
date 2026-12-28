import {
    Color3, Color4, DynamicTexture, Matrix, Mesh, MeshBuilder, ParticleSystem, Scalar, StandardMaterial, Vector3, VertexBuffer, VertexData
} from "@babylonjs/core";
import { scene } from "../base.ts";
import { ZONES, WEAPON } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { particlesTexture } from "../particles.ts";
import {
    cameraPivot, getPlayerPosition, isPlayerGrounded, placePlayer, playerRoot, setCameraDistance, setCameraShake,
    setPlayerControls, setPlayerSpeedFactor, setPlayerVisible, teleportPlayer
} from "../player.ts";
import { equipWeapon, hasFiredWeapon, isWeaponEquipped, weaponRoot } from "../weapon.ts";
import { hudMessages } from "../hud.ts";
import { setWhiteFade } from "../screens.ts";
import { getNearDistance, interactions, setInteractionsEnabled } from "../game/interactions.ts";
import { createColorShard } from "./color_shard.ts";
import { createPaintedRock } from "./painted_rock.ts";
import { createSky } from "./sky.ts";
import { travelerRoot } from "./friedrich_traveler.ts";
import { activeZone, createRandom, createZone, createZoneMaterial } from "./zone.ts";


// réglages de la zone 
const FRIEDRICH = ZONES.FRIEDRICH;
const {
    MOUNTAIN, PATH, SUMMIT, CONTEMPLATION, FOG_LEVELS, RIDGES_MIN_Y, WIND,
    ROCK, DECOR_ROCKS, TREE, TUTORIAL,
    CLOUDS_Y, CLOUDS_FLOOR_Y, CLOUDS_SIZE, CLOUDS_COLOR, CLOUDS_GLOW, CLOUD_LAYERS, CLOUD_TEXTURE, CLOUD_BLOBS, CLOUD_COLOR,
    PUFF_CAPACITY, PUFF_RATE, PUFF_AREA, PUFF_BELOW, PUFF_COLOR, PUFF_SIZE_MIN, PUFF_SIZE_MAX, PUFF_LIFE_MIN, PUFF_LIFE_MAX, PUFF_DRIFT, PUFF_PREWARM_CYCLES, PUFF_PREWARM_STEP,
    SKY, RIDGES, RIDGE_SEGMENTS, SEED
} = FRIEDRICH;
const { FLOAT_HEIGHT, PICKUP_DISTANCE, PICKUP_HEIGHT_DIFF, PRIORITY } = WEAPON;

const random = createRandom(SEED);
let contemplated = false;
let contemplating = false;
let contemplationTime = 0;

// On fait une zone d'ambiance et le brouillard est modifié selon l'altitude
export const friedrichZone = createZone(FRIEDRICH);
const root = friedrichZone.root;
const atmosphere = { ...FRIEDRICH.ATMOSPHERE, FOG_COLOR:FRIEDRICH.ATMOSPHERE.FOG_COLOR.clone() };
friedrichZone.atmosphere = atmosphere;

function direction(angle:number):Vector3 {
    return new Vector3(Math.sin(angle), 0, Math.cos(angle));
}

// profil de la montagne
const MOUNTAIN_HEIGHT = MOUNTAIN.TOP_Y - MOUNTAIN.BOTTOM_Y;
function mountainRadius(y:number):number {
    const t = 1 - Math.sqrt(Scalar.Clamp((MOUNTAIN.TOP_Y - y) / MOUNTAIN_HEIGHT, 0, 1));
    return MOUNTAIN.RADIUS_BOTTOM + (MOUNTAIN.RADIUS_TOP - MOUNTAIN.RADIUS_BOTTOM) * t;
}

//chemin en spirale autour de la montagne
const pathHeight = (u:number) => PATH.START_Y + (MOUNTAIN.TOP_Y - PATH.START_Y) * u;
const pathAngle  = (u:number) => PATH.START_ANGLE + u * PATH.TURNS * Math.PI * 2;
function pathPoint(u:number, offset:number, dy:number = 0):Vector3 {
    const y = pathHeight(u);
    return direction(pathAngle(u)).scaleInPlace(mountainRadius(y) + offset).addInPlaceFromFloats(0, y + dy, 0);
}
const PATH_MIDDLE = PATH.OUTER / 2.5;
const LENGTH_SAMPLES = 4000;
const lengths:number[] = [0];
for( let i = 1; i <= LENGTH_SAMPLES; i++ ) {
    const a = pathPoint((i - 1) / LENGTH_SAMPLES, PATH_MIDDLE);
    const b = pathPoint(i / LENGTH_SAMPLES, PATH_MIDDLE);
    lengths.push(lengths[i - 1] + Vector3.Distance(a, b));
}
const PATH_LENGTH = lengths[LENGTH_SAMPLES];
const START_SLOPE = lengths[1] * LENGTH_SAMPLES;
function lengthAt(u:number):number {
    if( u <= 0 ) return u * START_SLOPE;
    if( u >= 1 ) return PATH_LENGTH;
    const f = u * LENGTH_SAMPLES;
    const i = Math.floor(f);
    return Scalar.Lerp(lengths[i], lengths[i + 1], f - i);
}

// on convertit une distance en u 
function uAt(length:number):number {
    if( length <= 0 ) return length / START_SLOPE;
    if( length >= PATH_LENGTH ) return 1;
    let low = 0;
    let high = LENGTH_SAMPLES;
    while( high - low > 1 ) {
        const middle = (low + high) >> 1;
        if( lengths[middle] < length ) low = middle; else high = middle;
    }
    return (low + (length - lengths[low]) / (lengths[high] - lengths[low])) / LENGTH_SAMPLES;
}
function pathForward(u:number):Vector3 {
    const forward = pathPoint(u + .001, PATH_MIDDLE).subtract(pathPoint(u, PATH_MIDDLE));
    forward.y = 0;
    return forward.normalize();
}

//le chemin est irrégulier et y'a des trous à sauter
const gaps = PATH.GAPS.map(({ U, LENGTH, STONES }) => ({ start:lengthAt(U), end:lengthAt(U) + LENGTH, stones:STONES }));
const isNearGap = (length:number, margin:number) => gaps.some(({ start, end }) => length > start - margin && length < end + margin);
const edgeNoise = (length:number) => (Math.sin(length * .9) * .6 + Math.sin(length * 2.3 + 1) * .4) * PATH.EDGE_NOISE;

const rockMaterial = createZoneMaterial("friedrich.rockMaterial", Color3.White());
const rockOptions = (radiusTop:number, radiusBottom:number, height:number) => ({
    radiusTop, radiusBottom, height, sides:ROCK.SIDES, rings:ROCK.RINGS, jitter:ROCK.JITTER,
    dark:ROCK.DARK, light:ROCK.LIGHT, moss:ROCK.MOSS, strata:ROCK.STRATA, random,
});
function addSolid<T extends Mesh>(mesh:T, position:Vector3):T {
    mesh.position.copyFrom(position);
    mesh.material        = rockMaterial;
    mesh.checkCollisions = true;
    mesh.parent          = root;
    return mesh;
}


// Montagne
addSolid(createPaintedRock("friedrich.mountain", {
    ...rockOptions(MOUNTAIN.RADIUS_TOP, MOUNTAIN.RADIUS_BOTTOM, MOUNTAIN_HEIGHT),
    sides:MOUNTAIN.SIDES, rings:MOUNTAIN.RINGS, jitter:MOUNTAIN.JITTER, strata:MOUNTAIN.STRATA,
}), new Vector3(0, MOUNTAIN.TOP_Y, 0));

//corniche
const ledgeMaterial = createZoneMaterial("friedrich.ledgeMaterial", Color3.White());
ledgeMaterial.backFaceCulling = false;
function createLedgeCap(name:string, corners:Vector3[], outward:Vector3):void {
    const data = new VertexData();
    data.positions = corners.flatMap(corner => corner.asArray());
    data.colors    = [ROCK.LIGHT, ROCK.LIGHT, ROCK.LIGHT, ROCK.DARK].flatMap(color => [color.r, color.g, color.b, 1]);
    const normals:number[] = [];
    data.indices = [0, 1, 2, 0, 2, 3];
    VertexData.ComputeNormals(data.positions, data.indices, normals);
    if( Vector3.Dot(Vector3.FromArray(normals), outward) < 0 ) {
        data.indices = [0, 2, 1, 0, 3, 2];
        VertexData.ComputeNormals(data.positions, data.indices, normals);
    }
    data.normals = normals;
    const cap = new Mesh(name, scene);
    data.applyToMesh(cap);
    addSolid(cap, Vector3.Zero());
    cap.material = ledgeMaterial;
}
function createLedge(name:string, from:number, to:number):Mesh {
    const count = Math.max(2, Math.ceil((to - from) / PATH.STEP) + 1);
    const lines:Vector3[][] = [[], [], [], []];
    for( let i = 0; i < count; i++ ) {
        const length = from + (to - from) * i / (count - 1);
        const u = uAt(length);
        const edge = PATH.OUTER + edgeNoise(length);
        lines[0].push(pathPoint(u, PATH.INNER));
        lines[1].push(pathPoint(u, edge));
        lines[2].push(pathPoint(u, edge - .3, -PATH.LIP_DROP));
        lines[3].push(pathPoint(u, PATH.INNER + .2, -PATH.UNDER_DROP));
    }
    let ledge = MeshBuilder.CreateRibbon(name, { pathArray:lines }, scene);
    if( ledge.getVerticesData(VertexBuffer.NormalKind)![1] < 0 ) {
        ledge.dispose();
        ledge = MeshBuilder.CreateRibbon(name, { pathArray:lines, sideOrientation:Mesh.BACKSIDE }, scene);
    }
    const vertices = ledge.getTotalVertices();
    const colors:number[] = [];
    for( let v = 0; v < vertices; v++ ) {
        const line = Math.floor(v / count);
        const shade = .85 + random() * .3;
        const color = line < 2 ? PATH.GROUND_COLOR : line === 2 ? ROCK.LIGHT : ROCK.DARK;
        colors.push(color.r * shade, color.g * shade, color.b * shade, 1);
    }
    ledge.setVerticesData(VertexBuffer.ColorKind, colors);
    addSolid(ledge, Vector3.Zero());
    ledge.material = ledgeMaterial;
    const starts = lines.map(line => line[0]);
    const ends   = lines.map(line => line[count - 1]);
    createLedgeCap(`${name}.start`, starts, lines[0][0].subtract(lines[0][1]));
    createLedgeCap(`${name}.end`, ends, lines[0][count - 1].subtract(lines[0][count - 2]));
    return ledge;
}
let ledgeStart = -PATH.BEFORE_START;
//pierres pour traverser les trous
gaps.forEach(({ start, end }, i) => {
    createLedge(`friedrich.ledge.${i}`, ledgeStart, start);
    ledgeStart = end;
});
createLedge(`friedrich.ledge.${gaps.length}`, ledgeStart, PATH_LENGTH);

gaps.forEach(({ start, end, stones }, g) => {
    for( let s = 0; s < stones; s++ ) {
        const u = uAt(start + (end - start) * (s + 1) / (stones + 1));
        const side = s % 2 === 0 ? 1 : -1;
        const rise = random() * PATH.STONE_RISE;
        addSolid(
            createPaintedRock(`friedrich.stone.${g}.${s}`, rockOptions(PATH.STONE_RADIUS, PATH.STONE_RADIUS * 1.3, PATH.STONE_DEPTH)),
            pathPoint(u, PATH_MIDDLE + side * PATH.STONE_ZIGZAG, rise)
        );
    }
});

//rocher et sapin sur le chemin
const { RADIUS_TOP, RADIUS_BOTTOM, HEIGHT, RISE, OFFSET } = PATH.BOULDER;
const boulderModel = addSolid(createPaintedRock("friedrich.boulder", rockOptions(RADIUS_TOP, RADIUS_BOTTOM, HEIGHT)), Vector3.Zero());
boulderModel.isVisible       = false;
boulderModel.checkCollisions = false;
const boulderLengths = PATH.BOULDERS.map(lengthAt);
boulderLengths.forEach((length, i) => {
    const boulder = boulderModel.createInstance(`friedrich.boulder.${i}`);
    boulder.position.copyFrom(pathPoint(uAt(length), OFFSET, RISE));
    boulder.rotation.y      = random() * Math.PI * 2;
    boulder.checkCollisions = true;
    boulder.parent          = root;
});
const decorModels = Array.from({ length:DECOR_ROCKS.VARIANTS }, (_, i) => {
    const model = createPaintedRock(`friedrich.decorRock.${i}`, rockOptions(1, 1.5 + random() * .5, 1));
    model.material   = rockMaterial;
    model.isVisible  = false;
    model.isPickable = false;
    model.parent     = root;
    return model;
});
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
for( let placed = 0, tries = 0; placed < PATH.TREES && tries < PATH.TREES * 20; tries++ ) {
    const length = random() * PATH_LENGTH;
    if( length < PATH.TREE_CLEAR || isNearGap(length, PATH.TREE_CLEAR) ) continue;
    if( boulderLengths.some(boulder => Math.abs(boulder - length) < PATH.TREE_CLEAR) ) continue;
    const tree = treeModel.createInstance(`friedrich.pathTree.${placed}`);
    tree.position.copyFrom(pathPoint(uAt(length), PATH.OUTER + edgeNoise(length) - .5, -.05));
    tree.scaling.setAll(.8 + random() * .7);
    tree.checkCollisions = true;
    tree.isPickable      = false;
    tree.parent          = root;
    placed++;
}
for( let placed = 0; placed < DECOR_ROCKS.COUNT; placed++ ) {
    const angle = random() * Math.PI * 2;
    const ring = DECOR_ROCKS.RING_MIN + random() * (DECOR_ROCKS.RING_MAX - DECOR_ROCKS.RING_MIN);
    const x = Math.sin(angle) * ring;
    const z = Math.cos(angle) * ring;
    const height = DECOR_ROCKS.HEIGHT_MIN + random() * (DECOR_ROCKS.HEIGHT_MAX - DECOR_ROCKS.HEIGHT_MIN);
    const width = DECOR_ROCKS.WIDTH_MIN + random() * (DECOR_ROCKS.WIDTH_MAX - DECOR_ROCKS.WIDTH_MIN);
    const top = CLOUDS_Y + height;
    const rock = decorModels[placed % decorModels.length].createInstance(`friedrich.decorRock.${placed}`);
    rock.position.set(x, top, z);
    rock.scaling.set(width, height + DECOR_ROCKS.DEPTH, width);
    rock.rotation.y = random() * Math.PI * 2;
    rock.isPickable = false;
    rock.parent     = root;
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
}
//rocher au sommet de la montagne
const VIEW_YAW = SUMMIT.VIEW_ANGLE;
const outcropTop = direction(SUMMIT.VIEW_ANGLE).scaleInPlace(SUMMIT.OUTCROP_DISTANCE).addInPlaceFromFloats(0, MOUNTAIN.TOP_Y + SUMMIT.OUTCROP_HEIGHT, 0);
addSolid(createPaintedRock("friedrich.outcrop", rockOptions(SUMMIT.OUTCROP_RADIUS, SUMMIT.OUTCROP_RADIUS * 1.4, SUMMIT.OUTCROP_HEIGHT + 4)), outcropTop);
function summitPoint(angle:number, distance:number, dy:number = 0):Vector3 {
    return direction(SUMMIT.VIEW_ANGLE + angle).scaleInPlace(distance).addInPlaceFromFloats(0, MOUNTAIN.TOP_Y + dy, 0);
}
//La mer de nuages 
const cloudsMaterial = createZoneMaterial("friedrich.cloudsMaterial", CLOUDS_COLOR, CLOUDS_GLOW);
cloudsMaterial.backFaceCulling = false;
[CLOUDS_Y, CLOUDS_FLOOR_Y].forEach((y, i) => {
    const sheet = MeshBuilder.CreateGround(`friedrich.clouds.${i}`, { width:CLOUDS_SIZE, height:CLOUDS_SIZE }, scene);
    sheet.position.y = y;
    sheet.material   = cloudsMaterial;
    sheet.isPickable = false;
    sheet.parent     = root;
});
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
    return { texture, speed:SPEED, tiles:TILES };
});

//brume autours du joueur 
const puffEmitter = Vector3.Zero();
const puffs = new ParticleSystem("friedrich.puffs", PUFF_CAPACITY, scene);
puffs.particleTexture = particlesTexture;
puffs.emitter         = puffEmitter;
puffs.minEmitBox      = PUFF_AREA.negate();
puffs.maxEmitBox      = PUFF_AREA.clone();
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
function placePuffEmitter():void {
    const player = getPlayerPosition();
    puffEmitter.set(player.x, Math.min(player.y - PUFF_BELOW, root.position.y + CLOUDS_Y), player.z);
}

//création du ciel et des montagnes au loin
createSky("friedrich.sky", root, {
    diameter:SKY.DIAMETER, top:SKY.TOP, middle:SKY.MIDDLE, horizon:SKY.HORIZON,
    streaks:SKY.STREAKS, streakColor:SKY.STREAK_COLOR, textureSize:SKY.TEXTURE, random,
});

const ridges = RIDGES.map(({ DISTANCE, HEIGHT_MIN, HEIGHT_MAX, COLOR, BUMP_ANGLE, BUMP_HEIGHT, BUMP_WIDTH }, r) => {
    const phases = [random(), random(), random()].map(p => p * Math.PI * 2);
    const bumpAngle = SUMMIT.VIEW_ANGLE + BUMP_ANGLE;
    const bottom:Vector3[] = [];
    const top:Vector3[]    = [];
    for( let s = 0; s <= RIDGE_SEGMENTS; s++ ) {
        const angle = s / RIDGE_SEGMENTS * Math.PI * 2;
        const wave = (Math.sin(angle * 3 + phases[0]) * .5 + Math.sin(angle * 7 + phases[1]) * .3 + Math.sin(angle * 17 + phases[2]) * .2 + 1) / 2;
        const bumpDistance = Math.atan2(Math.sin(angle - bumpAngle), Math.cos(angle - bumpAngle));
        const bump = BUMP_HEIGHT * Math.exp(-(bumpDistance * bumpDistance) / (BUMP_WIDTH * BUMP_WIDTH));
        const height = HEIGHT_MIN + wave * (HEIGHT_MAX - HEIGHT_MIN) + bump;
        const x = Math.sin(angle) * DISTANCE;
        const z = Math.cos(angle) * DISTANCE;
        bottom.push(new Vector3(x, CLOUDS_Y - 2, z));
        top.push(new Vector3(x, CLOUDS_Y + height, z));
    }
    const ridge = MeshBuilder.CreateRibbon(`friedrich.ridge.${r}`, { pathArray:[bottom, top], sideOrientation:2 }, scene);
    const material = createZoneMaterial(`friedrich.ridgeMaterial.${r}`, Color3.Black(), COLOR);
    material.disableLighting = true;
    material.fogEnabled      = false;
    ridge.material   = material;
    ridge.isPickable = false;
    ridge.parent     = root;
    return ridge;
});
//on change le brouillard en fonction de l'altitude
function updateFog(y:number):void {
    let i = 0;
    while( i < FOG_LEVELS.length - 2 && y > FOG_LEVELS[i + 1].Y ) i++;
    const low = FOG_LEVELS[i];
    const high = FOG_LEVELS[i + 1];
    const t = Scalar.SmoothStep(0, 1, Scalar.Clamp((y - low.Y) / (high.Y - low.Y), 0, 1));
    atmosphere.FOG_DENSITY = Scalar.Lerp(low.DENSITY, high.DENSITY, t);
    Color3.LerpToRef(low.COLOR, high.COLOR, t, atmosphere.FOG_COLOR);
}
//les phases du vent 
type WindPhase = 'calm' | 'warning' | 'gust';
let windPhase:WindPhase = 'calm';
let windTimer  = WIND.CALM_MIN;
let windLevel  = 0;
let gustLevel  = 0;
let gustCount  = 0;
let stillMix   = 0;
let shakePhase = 0;
const windDirection = new Vector3(1, 0, 0);
const lastPlayerPosition = Vector3.Zero();
const shake = Vector3.Zero();
const randomBetween = (min:number, max:number) => min + Math.random() * (max - min);
const streakEmitter = Vector3.Zero();
const streaks = new ParticleSystem("friedrich.windStreaks", WIND.STREAK_CAPACITY, scene);
streaks.particleTexture = particlesTexture;
streaks.emitter         = streakEmitter;
streaks.minEmitBox      = WIND.STREAK_AREA.negate();
streaks.maxEmitBox      = WIND.STREAK_AREA.clone();
streaks.addColorGradient(0, new Color4(WIND.STREAK_COLOR.r, WIND.STREAK_COLOR.g, WIND.STREAK_COLOR.b, 0));
streaks.addColorGradient(.3, WIND.STREAK_COLOR);
streaks.addColorGradient(1, new Color4(WIND.STREAK_COLOR.r, WIND.STREAK_COLOR.g, WIND.STREAK_COLOR.b, 0));
streaks.billboardMode = ParticleSystem.BILLBOARDMODE_STRETCHED;
streaks.minSize       = .5;
streaks.maxSize       = 1;
streaks.minScaleX     = .05;
streaks.maxScaleX     = .1;
streaks.minScaleY     = 3;
streaks.maxScaleY     = 6;
streaks.minLifeTime   = .5;
streaks.maxLifeTime   = .9;
streaks.emitRate      = 0;
streaks.gravity       = Vector3.Zero();
streaks.blendMode     = ParticleSystem.BLENDMODE_STANDARD;
const isWindAllowed = () => !contemplating && getPlayerPosition().y - root.position.y < WIND.CALM_Y;
function updateWindPhase(dt:number):void {
    windTimer -= dt;
    if( windPhase === 'calm' ) {
        gustLevel = Math.max(0, gustLevel - dt / WIND.FADE);
        windLevel = Math.max(gustLevel, windLevel - dt / WIND.FADE);
        if( windTimer <= 0 && isWindAllowed() ) {
            windPhase = 'warning';
            windTimer = WIND.WARNING;
            windDirection.copyFrom(direction(Math.random() * Math.PI * 2));
            gustCount++;
        }
    } else if( windPhase === 'warning' ) {
        windLevel = WIND.WARNING_LEVEL * (1 - Math.max(windTimer, 0) / WIND.WARNING);
        if( windTimer <= 0 ) {
            windPhase = 'gust';
            windTimer = randomBetween(WIND.GUST_MIN, WIND.GUST_MAX);
        }
    } else {
        gustLevel = Math.min(1, gustLevel + dt / WIND.RISE);
        windLevel = Math.max(windLevel, gustLevel);
        if( windTimer <= 0 || !isWindAllowed() ) {
            windPhase = 'calm';
            windTimer = randomBetween(WIND.CALM_MIN, WIND.CALM_MAX);
        }
    }
}
function updateGustEffects(dt:number):void {
    const player = getPlayerPosition();
    const speed = Math.hypot(player.x - lastPlayerPosition.x, player.z - lastPlayerPosition.z) / dt;
    lastPlayerPosition.copyFrom(player);
    const still = speed < WIND.MOVING_SPEED ? 1 : 0;
    stillMix = still > stillMix ? Math.min(still, stillMix + WIND.SHAKE_BLEND * dt) : Math.max(still, stillMix - WIND.SHAKE_BLEND * dt);
    setPlayerSpeedFactor(1 - WIND.SLOWDOWN * gustLevel);
    const amplitude = gustLevel * Scalar.Lerp(WIND.SHAKE_WALK, WIND.SHAKE_STILL, stillMix);
    shakePhase += dt * Scalar.Lerp(WIND.SHAKE_WALK_FREQ, WIND.SHAKE_STILL_FREQ, stillMix) * Math.PI * 2;
    const side = Vector3.Dot(windDirection, playerRoot.right);
    shake.set(
        amplitude * (Math.sin(shakePhase) * .6 + Math.sin(shakePhase * 2.3 + 1.3) * .4),
        amplitude * (Math.sin(shakePhase * .83 + .5) * .6 + Math.sin(shakePhase * 1.9 + 2.1) * .4),
        gustLevel * WIND.LEAN * side + amplitude * .5 * Math.sin(shakePhase * 1.37)
    );
    setCameraShake(shake);
}
function updateWindVisuals(dt:number):void {
    for( const { texture, speed, tiles } of cloudLayers ) {
        texture.uOffset += (speed.x + windDirection.x * WIND.CLOUD_PUSH * windLevel * tiles / 5) * dt;
        texture.vOffset += (speed.y + windDirection.z * WIND.CLOUD_PUSH * windLevel * tiles / 5) * dt;
    }
    windDirection.scaleToRef(WIND.PUFF_PUSH * windLevel, puffs.gravity);
    streakEmitter.copyFrom(getPlayerPosition());
    streaks.emitRate = WIND.STREAK_RATE * gustLevel;
    windDirection.scaleToRef(WIND.STREAK_SPEED * .8, streaks.direction1);
    windDirection.scaleToRef(WIND.STREAK_SPEED * 1.2, streaks.direction2);
    streaks.direction1.y = -.5;
    streaks.direction2.y = .5;
}
function resetWindEffects():void {
    setPlayerSpeedFactor(1);
    setCameraShake(Vector3.Zero());
}
hooksRenderLoop.set('friedrich.wind', (dt:number) => {
    if( activeZone !== friedrichZone || dt <= 0 ) return;
    updateWindPhase(dt);
    if( contemplating ) resetWindEffects();
    else updateGustEffects(dt);
    updateWindVisuals(dt);
});
hudMessages.set('friedrich.wind', () => {
    if( activeZone !== friedrichZone || contemplating || gustCount > WIND.HINT_GUSTS ) return null;
    return windPhase === 'calm' ? null : WIND.HINT;
});

//voyageur caché au debut
travelerRoot.parent = root;
travelerRoot.position.copyFrom(outcropTop);
travelerRoot.rotation.y = VIEW_YAW;
travelerRoot.setEnabled(false);

const { MARKER } = SUMMIT; // le repère au sol pour dire ou aller
const markerTexture = new DynamicTexture("friedrich.marker.texture", MARKER.TEXTURE, scene, true);
const markerContext = markerTexture.getContext() as CanvasRenderingContext2D;
const markerCenter = MARKER.TEXTURE / 2;
const markerGradient = markerContext.createRadialGradient(markerCenter, markerCenter, 0, markerCenter, markerCenter, markerCenter);
markerGradient.addColorStop(0, "rgba(255, 255, 255, 1)");
markerGradient.addColorStop(.7, "rgba(255, 255, 255, 1)");
markerGradient.addColorStop(1, "rgba(255, 255, 255, 0)");
markerContext.fillStyle = markerGradient;
markerContext.fillRect(0, 0, MARKER.TEXTURE, MARKER.TEXTURE);
markerTexture.hasAlpha = true;
markerTexture.update();
const markerMaterial = new StandardMaterial("friedrich.marker.material", scene);
markerMaterial.diffuseTexture             = markerTexture;
markerMaterial.useAlphaFromDiffuseTexture = true;
markerMaterial.emissiveColor   = MARKER.COLOR;
markerMaterial.disableLighting = true;
markerMaterial.fogEnabled      = false;
const marker = MeshBuilder.CreateGround("friedrich.marker", { width:MARKER.RADIUS * 2, height:MARKER.RADIUS * 2 }, scene);
marker.position.copyFrom(outcropTop).addInPlaceFromFloats(0, MARKER.HEIGHT, 0);
marker.material   = markerMaterial;
marker.isPickable = false;
marker.parent     = root;
let markerTime = 0;
hooksRenderLoop.set('friedrich.marker', (dt:number) => {
    if( activeZone !== friedrichZone ) return;
    marker.setEnabled(!contemplated && !contemplating);
    markerTime += dt;
    markerMaterial.alpha = Scalar.Lerp(MARKER.ALPHA_MIN, MARKER.ALPHA_MAX, (Math.sin(markerTime * MARKER.PULSE) + 1) / 2);
});

//eclat de couleur du pistolet
const shardOffset = Vector3.TransformCoordinates(SUMMIT.SHARD_OFFSET, Matrix.RotationY(VIEW_YAW));
createColorShard(friedrichZone, outcropTop.add(shardOffset), () => contemplated);

weaponRoot.parent = root;
weaponRoot.position.copyFrom(summitPoint(SUMMIT.WEAPON_ANGLE, SUMMIT.WEAPON_DISTANCE, FLOAT_HEIGHT));
weaponRoot.setEnabled(false);
hooksRenderLoop.set('friedrich.weaponFloat', (dt:number) => {
    if( isWeaponEquipped() || activeZone !== friedrichZone ) return;
    weaponRoot.rotation.y += dt;
});
interactions.set('weapon.pickup', {
    label      : "Ramasser le pistolet",
    priority   : PRIORITY,
    getDistance: () => contemplated && !isWeaponEquipped() && activeZone === friedrichZone
        ? getNearDistance(weaponRoot.getAbsolutePosition(), PICKUP_DISTANCE, PICKUP_HEIGHT_DIFF)
        : null,
    action     : equipWeapon,
});

//départ du joueur avec le tableau
const startForward = pathForward(0);
friedrichZone.spawn    = root.position.add(pathPoint(0, PATH_MIDDLE));
friedrichZone.spawnYaw = Math.atan2(startForward.x, startForward.z);
const portal = friedrichZone.exit!;
portal.position.copyFrom(summitPoint(SUMMIT.PORTAL_ANGLE, SUMMIT.PORTAL_DISTANCE));
portal.rotation.y = SUMMIT.VIEW_ANGLE + SUMMIT.PORTAL_ANGLE;
portal.setEnabled(false);
hooksRenderLoop.set('friedrich.portal', () => {
    if( activeZone === friedrichZone ) portal.setEnabled(contemplated && isWeaponEquipped());
});

//ramène le joueur au dernier endroit si il tombe 
const checkpoint = Vector3.Zero();
let lastCheckY = 0;
let stuckTime  = 0;
hooksRenderLoop.set('friedrich.checkpoint', (dt:number) => {
    if( activeZone !== friedrichZone || contemplating ) return;
    const player = getPlayerPosition();
    const drop = checkpoint.y - player.y;
    const stuck = !isPlayerGrounded() && drop > PATH.STUCK_DROP && Math.abs(player.y - lastCheckY) < PATH.STUCK_MOVE * dt;
    stuckTime = stuck ? stuckTime + dt : 0;
    lastCheckY = player.y;
    if( drop > PATH.FALL_DROP || (isPlayerGrounded() && drop > PATH.PIT_DROP) || stuckTime > PATH.STUCK_TIME ) {
        teleportPlayer(checkpoint);
        stuckTime = 0;
    }
    else if( isPlayerGrounded() && drop < 1 ) checkpoint.copyFrom(player);
});

//animation ou le joueur est remplacé par le personnage du tableau
const { FADE, HOLD, CAM_DISTANCE, CAM_PITCH, DRIFT_PITCH, TITLE } = CONTEMPLATION;
const shoulder = cameraPivot.position.x;
let swapped = false;
function isOnOutcrop():boolean {
    const local = getPlayerPosition().subtract(root.position);
    return isPlayerGrounded()
        && Math.hypot(local.x - outcropTop.x, local.z - outcropTop.z) < SUMMIT.TRIGGER_RADIUS
        && local.y > outcropTop.y - .2;
}
const behindTraveler = direction(SUMMIT.VIEW_ANGLE).scaleInPlace(SUMMIT.OUTCROP_DISTANCE - SUMMIT.PLAYER_BACK)
    .addInPlaceFromFloats(0, MOUNTAIN.TOP_Y, 0).addInPlace(root.position);
function swapToTraveler():void {
    travelerRoot.setEnabled(true);
    placePlayer(behindTraveler, VIEW_YAW);
    setPlayerVisible(false);
    setCameraDistance(CAM_DISTANCE);
    cameraPivot.position.x = 0;
    cameraPivot.rotation.x = CAM_PITCH;
}
function swapBack():void {
    setPlayerVisible(true);
    setCameraDistance(null);
    cameraPivot.position.x = shoulder;
    cameraPivot.rotation.x = 0;
    contemplated = true;
    friedrichZone.spawn.copyFrom(behindTraveler);
    friedrichZone.spawnYaw = VIEW_YAW;
    weaponRoot.setEnabled(true);
}
hooksRenderLoop.set('friedrich.contemplation', (dt:number) => {
    if( activeZone !== friedrichZone ) return;
    if( !contemplating ) {
        if( contemplated || !isOnOutcrop() ) return;
        contemplating     = true;
        contemplationTime = 0;
        swapped           = false;
        setPlayerControls(false);
        setInteractionsEnabled(false);
        resetWindEffects();
    }
    contemplationTime += dt;
    const t = contemplationTime;
    if( t < FADE ) setWhiteFade(t / FADE);
    else if( !swapped ) {
        swapToTraveler();
        swapped = true;
    }
    if( t >= FADE && t < FADE + HOLD ) {
        setWhiteFade(Math.max(0, 1 - (t - FADE) / FADE));
        cameraPivot.rotation.x = CAM_PITCH + DRIFT_PITCH * Scalar.SmoothStep(0, 1, (t - FADE) / HOLD);
    }
    else if( t < FADE * 2 + HOLD ) setWhiteFade((t - FADE - HOLD) / FADE);
    else {
        if( !contemplated ) swapBack();
        setWhiteFade(Math.max(0, 1 - (t - FADE * 2 - HOLD) / FADE));
        if( t >= FADE * 3 + HOLD ) {
            setWhiteFade(0);
            setPlayerControls(true);
            setInteractionsEnabled(true);
            contemplating = false;
        }
    }
});
hudMessages.set('friedrich.contemplation', () =>
    contemplating && contemplationTime > FADE * 2 && contemplationTime < FADE + HOLD ? TITLE : null
);
//entrée et sortie du tableau
let timeInZone = 0;
friedrichZone.onEnter.push(() => {
    timeInZone = 0;
    gustCount  = 0;
    windPhase  = 'calm';
    windTimer  = WIND.CALM_MIN;
    windLevel  = 0;
    gustLevel  = 0;
    checkpoint.copyFrom(friedrichZone.spawn);
    lastPlayerPosition.copyFrom(friedrichZone.spawn);
    placePuffEmitter();
    puffs.start();
    streaks.start();
});
friedrichZone.onExit.push(() => {
    puffs.stop();
    puffs.reset();
    streaks.stop();
    streaks.reset();
    resetWindEffects();
});
hooksRenderLoop.set('friedrich.altitude', () => {
    if( activeZone !== friedrichZone ) return;
    const y = getPlayerPosition().y - root.position.y;
    updateFog(y);
    ridges.forEach(ridge => ridge.setEnabled(y > RIDGES_MIN_Y));
    placePuffEmitter();
});

//message d'aide pour le joueur
const firstJump = gaps.find(({ stones }) => stones === 0)!;
let jumped = false;
const playerProgress = () => lengthAt((getPlayerPosition().y - root.position.y - PATH.START_Y) / (MOUNTAIN.TOP_Y - PATH.START_Y));
hooksRenderLoop.set('friedrich.tutorial', (dt:number) => {
    if( activeZone !== friedrichZone ) return;
    timeInZone += dt;
    if( isPlayerGrounded() && playerProgress() > firstJump.end ) jumped = true;
});
hudMessages.set('friedrich.tutorial', () => {
    if( activeZone !== friedrichZone || contemplating ) return null;
    if( contemplated && !isWeaponEquipped() ) return "Ramasse le pistolet à peinture";
    if( isWeaponEquipped() && !hasFiredWeapon() ) return "[Clic] Tirer de la peinture";
    if( !jumped ) {
        const progress = playerProgress();
        if( progress > firstJump.start - TUTORIAL.JUMP_AHEAD && progress < firstJump.end ) return "[Espace] Sauter";
    }
    if( timeInZone < TUTORIAL.MOVE_TIME ) return "[ZQSD] Avancer · [Souris] Regarder";
    return null;
});
