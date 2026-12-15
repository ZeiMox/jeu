import { Color3, Color4, DirectionalLight, DynamicTexture, type Mesh, MeshBuilder, ParticleSystem, PointLight, Texture, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { ZONES } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { hasColor } from "../game/color_progress.ts";
import { hudMessages } from "../hud.ts";
import { particlesTexture } from "../particles.ts";
import { createColorShard } from "./color_shard.ts";
import { demonsRoot, getDemonsAlive, getDemonsCount } from "./martin_demons.ts";
import { activeZone, createRandom, createZone, createZoneMaterial } from "./zone.ts";

/*
    Tableau 3 — Pandémonium (John Martin) → rouge.
    Un champ de lave craquelée qui coule et pulse devant un immense palais à colonnade ; on y va de pierre en pierre.
    Des torches vacillent, des braises montent de la lave, une fumée sombre roule au loin, des éclairs zèbrent
    le ciel noir. Tomber dans la lave ramène à la dernière pierre. L'éclat rouge attend sous la colonnade,
    gardé par des démons (paintings/martin_demons.ts) qu'il faut abattre au pistolet.
 */

/* VARIABLES */
// Configurations
const {
    LAVA_Y, LAVA_SIZE, LAVA_PULSE, LAVA_PULSE_SPEED, LAVA_TEXTURE, LAVA_CELLS, LAVA_TILES, LAVA_VEIN_WIDTH,
    LAVA_CRUST, LAVA_HOT, LAVA_VEIN, LAVA_FLOW, LAVA_CRUST_FLOW,
    STONES, STONE_DEPTH, STONE_SIDES, ROCK_COLOR,
    TERRACE_Z_MIN, TERRACE_Z_MAX, TERRACE_WIDTH, TERRACE_DEPTH, COLUMN_Z, COLUMN_COUNT, COLUMN_SPACING, COLUMN_RADIUS,
    COLUMN_HEIGHT, ENTABLATURE_HEIGHT, BACK_WALL_Z, PALACE_COLOR, PALACE_GLOW, SHARD_POSITION,
    TORCH_POSITIONS, TORCH_HEIGHT, TORCH_POST_SIZE, TORCH_FLAME_SIZE, TORCH_GLOW, TORCH_LIGHT_COLOR, TORCH_INTENSITY, TORCH_RANGE, TORCH_FLICKER, TORCH_FLICKER_SPEED,
    ROCK_COUNT, ROCK_RING_MIN, ROCK_RING_MAX, ROCK_SIZE_MIN, ROCK_SIZE_MAX, ROCK_CLEARANCE,
    SMOKE_CAPACITY, SMOKE_RATE, SMOKE_AREA, SMOKE_COLOR, SMOKE_SIZE_MIN, SMOKE_SIZE_MAX, SMOKE_LIFE_MIN, SMOKE_LIFE_MAX, SMOKE_SPEED,
    LIGHTNING, ATMOSPHERE,
    EMBER_CAPACITY, EMBER_RATE, EMBER_AREA, EMBER_COLOR, EMBER_SIZE_MIN, EMBER_SIZE_MAX, EMBER_LIFE_MIN, EMBER_LIFE_MAX, EMBER_SPEED,
    SEED
} = ZONES.MARTIN;
const random = createRandom(SEED);
// Temps écoulé (pulsation de la lave, flammes)
let time = 0;
// Éclairs : temps avant le prochain, temps depuis le début de l'éclair en cours (-1 : aucun)
let nextLightning = LIGHTNING.DELAY_MIN;
let lightningAge  = -1;

/* ZONE */
export const martinZone = createZone(ZONES.MARTIN);
const root = martinZone.root;

/* MATÉRIAUX */
const rockMaterial   = createZoneMaterial("martin.rockMaterial", ROCK_COLOR);
const palaceMaterial = createZoneMaterial("martin.palaceMaterial", PALACE_COLOR, PALACE_GLOW);
const lavaMaterial   = createZoneMaterial("martin.lavaMaterial", Color3.White(), Color3.White());
const flameMaterial  = createZoneMaterial("martin.flameMaterial", Color3.Black(), TORCH_GLOW);
flameMaterial.disableLighting = true;

/* LAVE */
// Croûte craquelée : cellules de Voronoï (répétables) dont les bords sont des veines brûlantes.
// Les pixels sont calculés une fois ; deux textures en reçoivent une copie (deux couches qui glissent différemment).
const lavaPixels = (() => {
    const size = LAVA_TEXTURE;
    const points = Array.from({ length:LAVA_CELLS }, () => [random(), random()]);
    const cell = 1 / Math.sqrt(LAVA_CELLS);
    const crust = Color3.FromHexString(LAVA_CRUST);
    const hot   = Color3.FromHexString(LAVA_HOT);
    const vein  = Color3.FromHexString(LAVA_VEIN);
    const image = new ImageData(size, size);
    for( let y = 0; y < size; y++ ) {
        for( let x = 0; x < size; x++ ) {
            // Deux plus proches distances, texture répétable (voisins décalés de ±1)
            let f1 = 9, f2 = 9;
            for( const [px, py] of points ) {
                for( let ox = -1; ox <= 1; ox++ ) for( let oy = -1; oy <= 1; oy++ ) {
                    const d = Math.hypot(x / size - px - ox, y / size - py - oy);
                    if( d < f1 ) { f2 = f1; f1 = d; }
                    else if( d < f2 ) f2 = d;
                }
            }
            // Distance au bord de la cellule, en tailles de cellule : veine au bord, croûte au centre
            const edge = (f2 - f1) / cell;
            const color = edge < LAVA_VEIN_WIDTH
                ? Color3.Lerp(vein, hot, edge / LAVA_VEIN_WIDTH)
                : Color3.Lerp(hot, crust, Math.min((edge - LAVA_VEIN_WIDTH) * 6, 1));
            const i = (y * size + x) * 4;
            image.data[i]     = color.r * 255;
            image.data[i + 1] = color.g * 255;
            image.data[i + 2] = color.b * 255;
            image.data[i + 3] = 255;
        }
    }
    return image;
})();
function createLavaTexture(name:string):DynamicTexture {
    const texture = new DynamicTexture(name, LAVA_TEXTURE, scene, true);
    (texture.getContext() as CanvasRenderingContext2D).putImageData(lavaPixels, 0, 0);
    texture.update();
    texture.wrapU  = Texture.WRAP_ADDRESSMODE;
    texture.wrapV  = Texture.WRAP_ADDRESSMODE;
    texture.uScale = LAVA_TILES;
    texture.vScale = LAVA_TILES;
    return texture;
}
// Couche lumineuse (émissive) et croûte (diffuse, éclairée), un peu décalées en échelle
const lavaGlowTexture  = createLavaTexture("martin.lavaGlow");
const lavaCrustTexture = createLavaTexture("martin.lavaCrust");
lavaCrustTexture.uScale = lavaCrustTexture.vScale = LAVA_TILES * .7;
lavaMaterial.emissiveTexture = lavaGlowTexture;
lavaMaterial.diffuseTexture  = lavaCrustTexture;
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

/* FUMÉE */
// Grosses volutes sombres qui montent lentement de la lave, tout autour
const smoke = new ParticleSystem("martin.smoke", SMOKE_CAPACITY, scene);
smoke.particleTexture = particlesTexture;
smoke.emitter         = martinZone.spawn.clone().addInPlaceFromFloats(0, LAVA_Y, SMOKE_AREA / 2);
smoke.minEmitBox      = new Vector3(-SMOKE_AREA, 0, -SMOKE_AREA);
smoke.maxEmitBox      = new Vector3(SMOKE_AREA, 0, SMOKE_AREA);
smoke.color1          = SMOKE_COLOR;
smoke.color2          = new Color4(SMOKE_COLOR.r * .6, SMOKE_COLOR.g * .6, SMOKE_COLOR.b * .6, SMOKE_COLOR.a);
smoke.colorDead       = new Color4(0, 0, 0, 0);
smoke.minSize         = SMOKE_SIZE_MIN;
smoke.maxSize         = SMOKE_SIZE_MAX;
smoke.minLifeTime     = SMOKE_LIFE_MIN;
smoke.maxLifeTime     = SMOKE_LIFE_MAX;
smoke.emitRate        = SMOKE_RATE;
smoke.direction1      = new Vector3(-SMOKE_SPEED.x, SMOKE_SPEED.y * .5, -SMOKE_SPEED.z);
smoke.direction2      = SMOKE_SPEED.clone();
smoke.minAngularSpeed = -.2;
smoke.maxAngularSpeed = .2;
smoke.gravity         = Vector3.Zero();
smoke.blendMode       = ParticleSystem.BLENDMODE_STANDARD;
// Fumée et braises ne tournent que dans le tableau
martinZone.onEnter.push(() => smoke.start());
martinZone.onExit.push(() => {
    smoke.stop();
    smoke.reset();
});

/* ÉCLAIRS */
// Quelques formes d'éclair (tube en zigzag du ciel vers l'horizon), une seule visible pendant un flash
const boltMaterial = createZoneMaterial("martin.boltMaterial", Color3.Black(), LIGHTNING.COLOR);
boltMaterial.disableLighting = true;
boltMaterial.fogEnabled      = false;
const bolts:Mesh[] = Array.from({ length:LIGHTNING.BOLTS }, (_, b) => {
    const path:Vector3[] = [];
    for( let s = 0; s <= LIGHTNING.SEGMENTS; s++ ) {
        const t = s / LIGHTNING.SEGMENTS;
        const jitter = s === 0 ? 0 : LIGHTNING.JITTER;
        path.push(new Vector3((random() - .5) * jitter * 2, LIGHTNING.HEIGHT * (1 - t), (random() - .5) * jitter));
    }
    const bolt = MeshBuilder.CreateTube(`martin.bolt.${b}`, { path, radius:LIGHTNING.RADIUS, tessellation:5 }, scene);
    bolt.material   = boltMaterial;
    bolt.isPickable = false;
    bolt.isVisible  = false;
    bolt.parent     = root;
    return bolt;
});
// Lumière du flash : toujours active, d'intensité nulle hors des éclairs (pas de recompilation des shaders)
const lightningLight = new DirectionalLight("martin.lightningLight", new Vector3(0, -1, -.5), scene);
lightningLight.diffuse   = LIGHTNING.LIGHT_COLOR;
lightningLight.specular  = Color3.Black();
lightningLight.intensity = 0;
lightningLight.parent    = root;
let activeBolt:Mesh = bolts[0];
// Un nouvel éclair : forme et direction au hasard devant le palais
function strikeLightning():void {
    activeBolt.isVisible = false;
    activeBolt = bolts[Math.floor(random() * bolts.length)];
    const angle = (random() * 2 - 1) * LIGHTNING.ARC;
    activeBolt.position.set(Math.sin(angle) * LIGHTNING.DISTANCE, 0, Math.cos(angle) * LIGHTNING.DISTANCE);
    lightningLight.direction.set(-Math.sin(angle), -1, -Math.cos(angle));
    lightningAge = 0;
}
// Flash : clignote FLICKERS fois en s'éteignant ; renvoie l'intensité (0 à 1)
function updateLightning(dt:number):number {
    nextLightning -= dt;
    if( nextLightning <= 0 ) {
        strikeLightning();
        nextLightning = LIGHTNING.DELAY_MIN + random() * (LIGHTNING.DELAY_MAX - LIGHTNING.DELAY_MIN);
    }
    if( lightningAge < 0 ) return 0;
    lightningAge += dt;
    const t = lightningAge / LIGHTNING.DURATION;
    if( t >= 1 ) {
        lightningAge = -1;
        activeBolt.isVisible = false;
        return 0;
    }
    const flash = (1 - t) * (Math.sin(t * LIGHTNING.FLICKERS * Math.PI * 2) > -.3 ? 1 : .15);
    activeBolt.isVisible = flash > .5;
    return flash;
}

/* DÉMONS */
// Ils gardent l'éclat sous la colonnade
demonsRoot.parent = root;

/* ANIMATION */
// La lave coule et pulse, les torches vacillent, les éclairs illuminent le brouillard
hooksRenderLoop.set('martin.animate', (dt:number) => {
    if( activeZone !== martinZone ) return;
    time += dt;
    lavaMaterial.emissiveColor.setAll(1 + Math.sin(time * LAVA_PULSE_SPEED) * LAVA_PULSE);
    lavaGlowTexture.uOffset  = time * LAVA_FLOW.x;
    lavaGlowTexture.vOffset  = time * LAVA_FLOW.y;
    lavaCrustTexture.uOffset = time * LAVA_CRUST_FLOW.x;
    lavaCrustTexture.vOffset = time * LAVA_CRUST_FLOW.y;
    for( const { flame, light, phase } of torches ) {
        const flicker = 1 + (Math.sin(time * TORCH_FLICKER_SPEED + phase) * .6 + Math.sin(time * TORCH_FLICKER_SPEED * 2.3 + phase) * .4) * TORCH_FLICKER;
        light.intensity = TORCH_INTENSITY * flicker;
        flame.scaling.setAll(flicker);
    }
    const flash = updateLightning(dt);
    lightningLight.intensity = flash * LIGHTNING.INTENSITY;
    ATMOSPHERE.FOG_COLOR.addToRef(LIGHTNING.FOG_FLASH.scale(flash), scene.fogColor);
    scene.clearColor.set(scene.fogColor.r, scene.fogColor.g, scene.fogColor.b, 1);
});

/* ÉCLAT ROUGE */
// Il n'apparaît qu'une fois tous les démons abattus
createColorShard(martinZone, SHARD_POSITION, () => getDemonsAlive() === 0);

/* HUD */
// Objectif du tableau, tant que la couleur n'est pas ramassée
hudMessages.set('martin.demons', () => {
    if( activeZone !== martinZone || hasColor("martin") ) return null;
    if( getDemonsAlive() === 0 ) return "Les démons sont tombés : l'éclat rouge est libre";
    return `[Clic] Abattre les démons du palais : ${getDemonsCount() - getDemonsAlive()} / ${getDemonsCount()}`;
});
