import { Color3, Color4, MeshBuilder, ParticleSystem, PointLight, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { ZONES } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { particlesTexture } from "../particles.ts";
import { createColorShard } from "./color_shard.ts";
import { activeZone, createRandom, createZone, createZoneMaterial } from "./zone.ts";

/*
    Tableau 3 — Pandémonium (John Martin) → rouge.
    Un champ de lave qui pulse devant un immense palais à colonnade ; on y va de pierre en pierre.
    Des torches vacillent devant le palais, des braises montent de la lave. Tomber dans la lave ramène
    à la dernière pierre. L'éclat rouge attend sous la colonnade. (v2 : démons, éclairs, fumée.)
 */

/* VARIABLES */
// Configurations
const {
    LAVA_Y, LAVA_SIZE, LAVA_COLOR, LAVA_GLOW, LAVA_PULSE, LAVA_PULSE_SPEED,
    STONES, STONE_DEPTH, STONE_SIDES, ROCK_COLOR,
    TERRACE_Z_MIN, TERRACE_Z_MAX, TERRACE_WIDTH, TERRACE_DEPTH, COLUMN_Z, COLUMN_COUNT, COLUMN_SPACING, COLUMN_RADIUS,
    COLUMN_HEIGHT, ENTABLATURE_HEIGHT, BACK_WALL_Z, PALACE_COLOR, PALACE_GLOW, SHARD_POSITION,
    TORCH_POSITIONS, TORCH_HEIGHT, TORCH_POST_SIZE, TORCH_FLAME_SIZE, TORCH_GLOW, TORCH_LIGHT_COLOR, TORCH_INTENSITY, TORCH_RANGE, TORCH_FLICKER, TORCH_FLICKER_SPEED,
    ROCK_COUNT, ROCK_RING_MIN, ROCK_RING_MAX, ROCK_SIZE_MIN, ROCK_SIZE_MAX, ROCK_CLEARANCE,
    EMBER_CAPACITY, EMBER_RATE, EMBER_AREA, EMBER_COLOR, EMBER_SIZE_MIN, EMBER_SIZE_MAX, EMBER_LIFE_MIN, EMBER_LIFE_MAX, EMBER_SPEED,
    SEED
} = ZONES.MARTIN;
const random = createRandom(SEED);
// Temps écoulé (pulsation de la lave, flammes)
let time = 0;

/* ZONE */
export const martinZone = createZone(ZONES.MARTIN);
const root = martinZone.root;

/* MATÉRIAUX */
const rockMaterial   = createZoneMaterial("martin.rockMaterial", ROCK_COLOR);
const palaceMaterial = createZoneMaterial("martin.palaceMaterial", PALACE_COLOR, PALACE_GLOW);
const lavaMaterial   = createZoneMaterial("martin.lavaMaterial", LAVA_COLOR, LAVA_GLOW.clone());
const flameMaterial  = createZoneMaterial("martin.flameMaterial", Color3.Black(), TORCH_GLOW);
flameMaterial.disableLighting = true;

/* LAVE */
// Grand plan lumineux sous le niveau des pierres ; il n'est pas solide : on y tombe
const lava = MeshBuilder.CreateGround("martin.lava", { width:LAVA_SIZE, height:LAVA_SIZE }, scene);
lava.position.y = LAVA_Y;
lava.material   = lavaMaterial;
lava.isPickable = false;
lava.parent     = root;

/* CHEMIN DE PIERRES */
// Plateforme d'arrivée et pierres plates jusqu'au palais, en instances
const stoneModel = MeshBuilder.CreateCylinder("martin.stone", { diameter:2, height:1, tessellation:STONE_SIDES }, scene);
stoneModel.material  = rockMaterial;
stoneModel.isVisible = false;
stoneModel.parent    = root;
STONES.forEach(({ X, Z, RADIUS }, i) => {
    const stone = stoneModel.createInstance(`martin.stone.${i}`);
    stone.position.set(X, -STONE_DEPTH / 2, Z);
    stone.scaling.set(RADIUS, STONE_DEPTH, RADIUS);
    stone.rotation.y      = random() * Math.PI;
    stone.checkCollisions = true;
    stone.parent          = root;
});

/* PALAIS */
// Terrasse (dessus au niveau du chemin), mur du fond, toit
const terraceDepth = TERRACE_Z_MAX - TERRACE_Z_MIN;
const terrace = MeshBuilder.CreateBox("martin.terrace", { width:TERRACE_WIDTH, height:TERRACE_DEPTH, depth:terraceDepth }, scene);
terrace.position.set(0, -TERRACE_DEPTH / 2, (TERRACE_Z_MIN + TERRACE_Z_MAX) / 2);
const palaceHeight = COLUMN_HEIGHT + ENTABLATURE_HEIGHT;
const backWall = MeshBuilder.CreateBox("martin.backWall", { width:TERRACE_WIDTH, height:palaceHeight, depth:1 }, scene);
backWall.position.set(0, palaceHeight / 2, BACK_WALL_Z);
const roofDepth = BACK_WALL_Z - COLUMN_Z + 2;
const roof = MeshBuilder.CreateBox("martin.roof", { width:TERRACE_WIDTH, height:ENTABLATURE_HEIGHT, depth:roofDepth }, scene);
roof.position.set(0, COLUMN_HEIGHT + ENTABLATURE_HEIGHT / 2, (COLUMN_Z + BACK_WALL_Z) / 2);
for( const part of [terrace, backWall, roof] ) {
    part.material        = palaceMaterial;
    part.checkCollisions = true;
    part.parent          = root;
}
// Colonnade en instances
const columnModel = MeshBuilder.CreateCylinder("martin.column", { diameter:COLUMN_RADIUS * 2, height:COLUMN_HEIGHT, tessellation:12 }, scene);
columnModel.material  = palaceMaterial;
columnModel.isVisible = false;
columnModel.parent    = root;
for( let i = 0; i < COLUMN_COUNT; i++ ) {
    const column = columnModel.createInstance(`martin.column.${i}`);
    column.position.set((i - (COLUMN_COUNT - 1) / 2) * COLUMN_SPACING, COLUMN_HEIGHT / 2, COLUMN_Z);
    column.checkCollisions = true;
    column.parent          = root;
}

/* TORCHES */
// Poteau, flamme lumineuse et vraie lumière qui vacille
const torches = TORCH_POSITIONS.map((position, i) => {
    const post = MeshBuilder.CreateCylinder(`martin.torch.${i}.post`, { diameter:TORCH_POST_SIZE, height:TORCH_HEIGHT, tessellation:6 }, scene);
    post.position.copyFrom(position).addInPlaceFromFloats(0, TORCH_HEIGHT / 2, 0);
    post.material        = rockMaterial;
    post.checkCollisions = true;
    post.parent          = root;
    const flame = MeshBuilder.CreateSphere(`martin.torch.${i}.flame`, { diameter:TORCH_FLAME_SIZE, segments:6 }, scene);
    flame.position.copyFrom(position).addInPlaceFromFloats(0, TORCH_HEIGHT + TORCH_FLAME_SIZE / 2, 0);
    flame.material   = flameMaterial;
    flame.isPickable = false;
    flame.parent     = root;
    const light = new PointLight(`martin.torch.${i}.light`, flame.position.clone(), scene);
    light.diffuse   = TORCH_LIGHT_COLOR;
    light.specular  = Color3.Black();
    light.intensity = TORCH_INTENSITY;
    light.range     = TORCH_RANGE;
    light.parent    = root;
    return { flame, light, phase:random() * Math.PI * 2 };
});

/* ROCHERS DANS LA LAVE */
// Blocs sombres, loin du chemin
const rockModel = MeshBuilder.CreateSphere("martin.rock", { diameter:1, segments:5 }, scene);
rockModel.material  = rockMaterial;
rockModel.isVisible = false;
rockModel.parent    = root;
const pathPoints = STONES.map(({ X, Z }) => new Vector3(X, 0, Z));
for( let i = 0; i < ROCK_COUNT; i++ ) {
    const angle    = random() * Math.PI * 2;
    const distance = ROCK_RING_MIN + random() * (ROCK_RING_MAX - ROCK_RING_MIN);
    const size     = ROCK_SIZE_MIN + random() * (ROCK_SIZE_MAX - ROCK_SIZE_MIN);
    const position = new Vector3(Math.sin(angle) * distance, LAVA_Y, Math.cos(angle) * distance);
    // Ni sur le chemin, ni dans le palais
    const nearPath = pathPoints.some(point => Vector3.Distance(point, position) < ROCK_CLEARANCE + size);
    const inPalace = position.z > TERRACE_Z_MIN - size && Math.abs(position.x) < TERRACE_WIDTH / 2 + size;
    if( nearPath || inPalace ) continue;
    const rock = rockModel.createInstance(`martin.rock.${i}`);
    rock.position.copyFrom(position);
    rock.scaling.set(size, size * .8, size);
    rock.rotation.y      = random() * Math.PI;
    rock.checkCollisions = true;
    rock.parent          = root;
}

/* BRAISES */
// Petites particules lumineuses qui montent de la lave autour du chemin
const emberEmitter = martinZone.spawn.clone().addInPlaceFromFloats(0, LAVA_Y, EMBER_AREA / 2);
const embers = new ParticleSystem("martin.embers", EMBER_CAPACITY, scene);
embers.particleTexture = particlesTexture;
embers.emitter         = emberEmitter;
embers.minEmitBox      = new Vector3(-EMBER_AREA, 0, -EMBER_AREA);
embers.maxEmitBox      = new Vector3(EMBER_AREA, 0, EMBER_AREA);
embers.color1          = EMBER_COLOR;
embers.color2          = new Color4(EMBER_COLOR.r, EMBER_COLOR.g * .6, EMBER_COLOR.b, 1);
embers.colorDead       = new Color4(EMBER_COLOR.r, 0, 0, 0);
embers.minSize         = EMBER_SIZE_MIN;
embers.maxSize         = EMBER_SIZE_MAX;
embers.minLifeTime     = EMBER_LIFE_MIN;
embers.maxLifeTime     = EMBER_LIFE_MAX;
embers.emitRate        = EMBER_RATE;
embers.direction1      = new Vector3(-EMBER_SPEED.x, EMBER_SPEED.y * .5, -EMBER_SPEED.z);
embers.direction2      = EMBER_SPEED.clone();
embers.gravity         = Vector3.Zero();
embers.blendMode       = ParticleSystem.BLENDMODE_ADD;
// Les braises ne tournent que dans le tableau
martinZone.onEnter.push(() => embers.start());
martinZone.onExit.push(() => {
    embers.stop();
    embers.reset();
});

/* ANIMATION */
// La lave pulse, les torches vacillent
hooksRenderLoop.set('martin.animate', (dt:number) => {
    if( activeZone !== martinZone ) return;
    time += dt;
    LAVA_GLOW.scaleToRef(1 + Math.sin(time * LAVA_PULSE_SPEED) * LAVA_PULSE, lavaMaterial.emissiveColor);
    for( const { flame, light, phase } of torches ) {
        const flicker = 1 + (Math.sin(time * TORCH_FLICKER_SPEED + phase) * .6 + Math.sin(time * TORCH_FLICKER_SPEED * 2.3 + phase) * .4) * TORCH_FLICKER;
        light.intensity = TORCH_INTENSITY * flicker;
        flame.scaling.setAll(flicker);
    }
});

/* ÉCLAT ROUGE */
createColorShard(martinZone, SHARD_POSITION);
