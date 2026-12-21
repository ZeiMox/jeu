import {
    Color3, Color4, DirectionalLight, DynamicTexture, type Mesh, MeshBuilder, ParticleSystem, PointLight, Scalar,
    Texture, Vector3
} from "@babylonjs/core";
import { scene } from "../base.ts";
import { DEBUG, ZONES } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { hasColor } from "../game/color_progress.ts";
import { hudMessages } from "../hud.ts";
import { particlesTexture } from "../particles.ts";
import { getPlayerPosition, isPlayerGrounded, placePlayer, setCameraDistance } from "../player.ts";
import { equipWeapon, isWeaponEquipped, weaponRoot } from "../weapon.ts";
import { createColorShard } from "./color_shard.ts";
import { addDemon, demonsRoot, isDemonAttacking, isDemonDown, resetDemons } from "./martin_demons.ts";
import { bossRoot, getBossFlash, isBossActive, isBossDefeated, placeBoss, resetBoss, startBoss, stopBoss } from "./martin_boss.ts";
import { activeZone, createRandom, createZone, createZoneMaterial } from "./zone.ts";

/*
    Tableau 3 — Pandémonium (John Martin, 1841) → rouge.
    Chassé du Paradis, Satan fait surgir des flammes un palais pour y réunir les démons contre Dieu.
    Ici, pas de liberté : on est en enfer, et il faut s'en échapper. On commence au pied du palais ;
    la lave monte. On grimpe d'étage en étage par des escaliers de colonnes, en zigzag sur la façade,
    en repoussant les diablotins au pistolet. Toucher la lave ramène au dernier palier.
    Au loin, la silhouette géante de Satan, de dos et bras levés comme dans le tableau, voilée de brume
    dans un halo rouge, montre où aller. Au sommet, sous les éclairs, deux diablotins gardent le cadre de sortie ;
    quand ils tombent, Satan se retourne et vient combattre (paintings/martin_boss.ts). Vaincu, il laisse l'éclat rouge.
 */

/* VARIABLES */
// Configurations
const {
    CAM_DISTANCE, PALACE, PLAZA, STAIR, LAVA_RISE, INTRO_TIME, BURNED_TIME, SHARD_POSITION,
    LAVA_SIZE, LAVA_PULSE, LAVA_PULSE_SPEED, LAVA_TEXTURE, LAVA_CELLS, LAVA_TILES, LAVA_VEIN_WIDTH,
    LAVA_CRUST, LAVA_HOT, LAVA_VEIN, LAVA_FLOW, LAVA_CRUST_FLOW, ROCK_COLOR,
    TORCH_POSITIONS, TORCH_HEIGHT, TORCH_POST_SIZE, TORCH_FLAME_SIZE, TORCH_GLOW, TORCH_LIGHT_COLOR, TORCH_INTENSITY, TORCH_RANGE, TORCH_FLICKER, TORCH_FLICKER_SPEED,
    ROCK_COUNT, ROCK_RING_MIN, ROCK_RING_MAX, ROCK_SIZE_MIN, ROCK_SIZE_MAX,
    SMOKE_CAPACITY, SMOKE_RATE, SMOKE_AREA, SMOKE_COLOR, SMOKE_SIZE_MIN, SMOKE_SIZE_MAX, SMOKE_LIFE_MIN, SMOKE_LIFE_MAX, SMOKE_SPEED,
    LIGHTNING, DEMON, ATMOSPHERE,
    EMBER_CAPACITY, EMBER_RATE, EMBER_AREA, EMBER_COLOR, EMBER_SIZE_MIN, EMBER_SIZE_MAX, EMBER_LIFE_MIN, EMBER_LIFE_MAX, EMBER_SPEED,
    SEED
} = ZONES.MARTIN;
const { STOREY_HEIGHT, FRONT_Z, TERRACE_DEPTH, WIDTHS, BACK_Z, BASE_Y } = PALACE;
const random = createRandom(SEED);
// Nombre d'étages ; le toit du dernier est la terrasse du sommet
const STOREYS = WIDTHS.length;
const ROOF_Y  = STOREYS * STOREY_HEIGHT;
// Temps écoulé (pulsation de la lave, flammes, Satan)
let time = 0;
// Depuis l'entrée dans le tableau, depuis le dernier retour au palier
let elapsed    = 0;
let burnedTime = BURNED_TIME;
// Hauteur de la lave (repère de la zone), dernier palier atteint (0 : parvis)
let lavaY      = LAVA_RISE.START_Y;
let checkpoint = 0;
// Éclairs : temps avant le prochain, temps depuis le début de l'éclair en cours (-1 : aucun)
let nextLightning = 0;
let lightningAge  = -1;

/* ZONE */
export const martinZone = createZone(ZONES.MARTIN);
const root = martinZone.root;

/* GÉOMÉTRIE DU PALAIS */
// Hauteur d'une terrasse (0 : parvis, STOREYS : toit)
function terraceY(terrace:number):number {
    return terrace * STOREY_HEIGHT;
}
// Façade (avant) d'un étage
function facadeZ(storey:number):number {
    return FRONT_Z + storey * TERRACE_DEPTH;
}
// Étendue d'une terrasse : z avant, z arrière, demi-largeur
function terraceBounds(terrace:number):{ zMin:number, zMax:number, halfWidth:number } {
    if( terrace === 0 ) return { zMin:FRONT_Z - PLAZA.DEPTH, zMax:FRONT_Z, halfWidth:WIDTHS[0] / 2 + PLAZA.MARGIN };
    return {
        zMin     : facadeZ(terrace - 1),
        zMax     : terrace === STOREYS ? BACK_Z : facadeZ(terrace),
        halfWidth: WIDTHS[terrace - 1] / 2,
    };
}
// Escaliers : un par étage, contre sa façade, sur la terrasse de dessous ; sens alterné (zigzag)
const STEPS = Math.round(STOREY_HEIGHT / STAIR.STEP) - 1; // Colonnes par escalier (la dernière marche est le toit)
const stairs = WIDTHS.map((width, storey) => {
    const direction = storey % 2 === 0 ? 1 : -1; // Départ au bout droit (+X) ou gauche (-X)
    const z = facadeZ(storey) - STAIR.INSET;
    let x = direction * (width / 2 - STAIR.END_MARGIN);
    const columns:Vector3[] = []; // Dessus de chaque chapiteau
    for( let step = 1; step <= STEPS; step++ ) {
        columns.push(new Vector3(x, terraceY(storey) + step * STAIR.STEP, z));
        x -= direction * (STAIR.SPACING_MIN + random() * (STAIR.SPACING_MAX - STAIR.SPACING_MIN));
    }
    return { storey, direction, columns };
});
// Paliers : le parvis, puis l'arrivée de chaque escalier sur la terrasse du dessus, regard vers l'escalier suivant
const checkpoints = [
    { position:ZONES.MARTIN.SPAWN.clone(), yaw:ZONES.MARTIN.SPAWN_YAW },
    ...stairs.map(({ storey, direction, columns }) => {
        const last = columns[columns.length - 1];
        const { zMin, zMax } = terraceBounds(storey + 1);
        const next = stairs[storey + 1];
        const yaw = next ? Math.sign(next.columns[0].x - last.x) * Math.PI / 2 : 0;
        return { position:new Vector3(last.x - direction, terraceY(storey + 1), Math.min((zMin + zMax) / 2, zMin + TERRACE_DEPTH / 2)), yaw };
    }),
];

/* MATÉRIAUX */
const rockMaterial   = createZoneMaterial("martin.rockMaterial", ROCK_COLOR);
const palaceMaterial = createZoneMaterial("martin.palaceMaterial", PALACE.COLOR, PALACE.GLOW);
const capMaterial    = createZoneMaterial("martin.capMaterial", STAIR.CAP_COLOR, STAIR.CAP_GLOW);
// Corniche : sa face du dessus est au niveau du toit ; le décalage de profondeur la fait toujours passer devant
const corniceMaterial = createZoneMaterial("martin.corniceMaterial", STAIR.CAP_COLOR, STAIR.CAP_GLOW);
corniceMaterial.zOffset = PALACE.CORNICE_Z_OFFSET;
const bayMaterial    = createZoneMaterial("martin.bayMaterial", Color3.Black(), PALACE.BAY_GLOW.clone());
bayMaterial.disableLighting = true;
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
// Grand plan lumineux qui monte ; il n'est pas solide : on y tombe
const lava = MeshBuilder.CreateGround("martin.lava", { width:LAVA_SIZE, height:LAVA_SIZE }, scene);
lava.position.y = lavaY;
lava.material   = lavaMaterial;
lava.isPickable = false;
lava.parent     = root;
// Lumière de la lave, sous le joueur : plus elle monte, plus elle l'éclaire
const lavaLight = new PointLight("martin.lavaLight", Vector3.Zero(), scene);
lavaLight.diffuse   = LAVA_RISE.LIGHT_COLOR;
lavaLight.specular  = Color3.Black();
lavaLight.intensity = LAVA_RISE.LIGHT_INTENSITY;
lavaLight.range     = LAVA_RISE.LIGHT_RANGE;
lavaLight.parent    = root;

/* PARVIS */
// Dalle de pierre au pied du palais : la terrasse 0
{
    const { zMin, zMax, halfWidth } = terraceBounds(0);
    const plaza = MeshBuilder.CreateBox("martin.plaza", { width:halfWidth * 2, height:PLAZA.THICKNESS, depth:zMax - zMin }, scene);
    plaza.position.set(0, -PLAZA.THICKNESS / 2, (zMin + zMax) / 2);
    plaza.material        = rockMaterial;
    plaza.checkCollisions = true;
    plaza.parent          = root;
}

/* PALAIS */
// Étages en gradins : un bloc par étage, de la lave jusqu'à son toit, en retrait du précédent
WIDTHS.forEach((width, storey) => {
    const top   = terraceY(storey + 1);
    const front = facadeZ(storey);
    const block = MeshBuilder.CreateBox(`martin.storey.${storey}`, { width, height:top - BASE_Y, depth:BACK_Z - front }, scene);
    block.position.set(0, (top + BASE_Y) / 2, (front + BACK_Z) / 2);
    block.material        = palaceMaterial;
    block.checkCollisions = true;
    block.parent          = root;
    // Corniche au bord du toit : elle déborde sur la façade
    const cornice = MeshBuilder.CreateBox(`martin.storey.${storey}.cornice`, {
        width : width + PALACE.CORNICE_OVERHANG * 2,
        height: PALACE.CORNICE_HEIGHT,
        depth : PALACE.CORNICE_OVERHANG * 2,
    }, scene);
    cornice.position.set(0, top - PALACE.CORNICE_HEIGHT / 2, front);
    cornice.material        = corniceMaterial;
    cornice.checkCollisions = true;
    cornice.parent          = root;
});
// Pilastres (colonnes engagées dans la façade) et baies qui rougeoient entre eux, en instances
const pilasterModel = MeshBuilder.CreateCylinder("martin.pilaster", { diameter:PALACE.PILASTER_RADIUS * 2, height:1, tessellation:12 }, scene);
pilasterModel.material  = palaceMaterial;
pilasterModel.isVisible = false;
pilasterModel.parent    = root;
const bayModel = MeshBuilder.CreatePlane("martin.bay", { width:PALACE.BAY_WIDTH, height:PALACE.BAY_HEIGHT }, scene);
bayModel.material   = bayMaterial;
bayModel.isVisible  = false;
bayModel.isPickable = false;
bayModel.parent     = root;
WIDTHS.forEach((width, storey) => {
    const bottom = terraceY(storey);
    const height = STOREY_HEIGHT - PALACE.CORNICE_HEIGHT;
    const count  = Math.floor(width / PALACE.PILASTER_SPACING);
    const z      = facadeZ(storey) + PALACE.PILASTER_RADIUS - PALACE.PILASTER_OUT;
    for( let i = 0; i <= count; i++ ) {
        const x = (i - count / 2) * PALACE.PILASTER_SPACING;
        const pilaster = pilasterModel.createInstance(`martin.pilaster.${storey}.${i}`);
        pilaster.position.set(x, bottom + height / 2, z);
        pilaster.scaling.y = height;
        pilaster.parent    = root;
        if( i === count ) continue;
        // Une baie au milieu de la travée, posée sur la terrasse
        const bay = bayModel.createInstance(`martin.bay.${storey}.${i}`);
        bay.position.set(x + PALACE.PILASTER_SPACING / 2, bottom + PALACE.BAY_HEIGHT / 2, facadeZ(storey) - .02);
        bay.isPickable = false;
        bay.parent     = root;
    }
});

/* ESCALIERS DE COLONNES */
// Une colonne par marche, du sol de la terrasse jusque sous son chapiteau doré
const columnModel = MeshBuilder.CreateCylinder("martin.column", { diameter:STAIR.RADIUS * 2, height:1, tessellation:12 }, scene);
columnModel.material  = palaceMaterial;
columnModel.isVisible = false;
columnModel.parent    = root;
const capModel = MeshBuilder.CreateBox("martin.capital", { width:STAIR.CAP_SIZE, height:STAIR.CAP_HEIGHT, depth:STAIR.CAP_SIZE }, scene);
capModel.material  = capMaterial;
capModel.isVisible = false;
capModel.parent    = root;
for( const { storey, columns } of stairs ) {
    const floor = terraceY(storey);
    columns.forEach((top, i) => {
        const shaft = top.y - STAIR.CAP_HEIGHT - floor;
        const column = columnModel.createInstance(`martin.column.${storey}.${i}`);
        column.position.set(top.x, floor + shaft / 2, top.z);
        column.scaling.y       = shaft;
        column.checkCollisions = true;
        column.parent          = root;
        const cap = capModel.createInstance(`martin.capital.${storey}.${i}`);
        cap.position.set(top.x, top.y - STAIR.CAP_HEIGHT / 2, top.z);
        cap.rotation.y      = (random() - .5) * .3;
        cap.checkCollisions = true;
        cap.parent          = root;
    });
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
// Blocs sombres qui émergent autour du palais (la lave monte autour d'eux)
const rockModel = MeshBuilder.CreateSphere("martin.rock", { diameter:1, segments:5 }, scene);
rockModel.material  = rockMaterial;
rockModel.isVisible = false;
rockModel.parent    = root;
for( let i = 0; i < ROCK_COUNT; i++ ) {
    const angle    = random() * Math.PI * 2;
    const distance = ROCK_RING_MIN + random() * (ROCK_RING_MAX - ROCK_RING_MIN);
    const size     = ROCK_SIZE_MIN + random() * (ROCK_SIZE_MAX - ROCK_SIZE_MIN);
    const rock = rockModel.createInstance(`martin.rock.${i}`);
    rock.position.set(Math.sin(angle) * distance, LAVA_RISE.START_Y + random() * ROOF_Y * .5, FRONT_Z + Math.cos(angle) * distance);
    rock.scaling.set(size, size * (2 + random() * 3), size);
    rock.rotation.y = random() * Math.PI;
    rock.isPickable = false;
    rock.parent     = root;
}

/* BRAISES */
// Petites particules lumineuses qui montent de la lave autour du joueur (l'émetteur suit la lave)
const emberEmitter = Vector3.Zero();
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

/* FUMÉE */
// Grosses volutes sombres qui montent lentement de la lave, tout autour
const smokeEmitter = Vector3.Zero();
const smoke = new ParticleSystem("martin.smoke", SMOKE_CAPACITY, scene);
smoke.particleTexture = particlesTexture;
smoke.emitter         = smokeEmitter;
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

/* SATAN */
// Phare au loin, puis boss de fin (paintings/martin_boss.ts)
bossRoot.parent = root;

/* ÉCLAIRS */
// Quelques formes d'éclair (tube en zigzag du ciel vers la lave), une seule visible pendant un flash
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
// Centre du toit : les éclairs frappent autour
const roofCenter = new Vector3(0, ROOF_Y, (facadeZ(STOREYS - 1) + BACK_Z) / 2);
// Un nouvel éclair : forme, direction et distance au hasard autour du toit
function strikeLightning():void {
    activeBolt.isVisible = false;
    activeBolt = bolts[Math.floor(random() * bolts.length)];
    const angle    = random() * Math.PI * 2;
    const distance = LIGHTNING.DISTANCE_MIN + random() * (LIGHTNING.DISTANCE_MAX - LIGHTNING.DISTANCE_MIN);
    activeBolt.position.set(roofCenter.x + Math.sin(angle) * distance, lavaY, roofCenter.z + Math.cos(angle) * distance);
    lightningLight.direction.set(-Math.sin(angle), -1, -Math.cos(angle));
    lightningAge = 0;
}
// Flash : clignote FLICKERS fois en s'éteignant ; renvoie l'intensité (0 à 1). Seulement près du sommet
function updateLightning(dt:number, active:boolean):number {
    nextLightning -= dt;
    if( active && nextLightning <= 0 ) {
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

/* DIABLOTINS */
// Un (ou plus) au-dessus de chaque terrasse, sur le chemin entre deux escaliers ; d'autres autour du cadre
demonsRoot.parent = root;
for( let terrace = 1; terrace < STOREYS; terrace++ ) {
    const from = checkpoints[terrace].position;
    const to   = stairs[terrace].columns[0];
    for( let i = 1; i <= DEMON.PER_TERRACE; i++ ) {
        const t = i / (DEMON.PER_TERRACE + 1);
        addDemon(new Vector3(Scalar.Lerp(from.x, to.x, t), terraceY(terrace) + DEMON.HOVER, from.z));
    }
}
// Ceux du sommet : leur chute déclenche le combat contre Satan
const roofDemons:number[] = [];
for( let i = 0; i < DEMON.ROOF_COUNT; i++ ) {
    const side = i % 2 === 0 ? -1 : 1;
    roofDemons.push(addDemon(roofCenter.add(new Vector3(side * WIDTHS[STOREYS - 1] / 4, DEMON.HOVER, -TERRACE_DEPTH / 4))));
}
// Arène du combat : le toit ; on y reprend au point de reprise du sommet
placeBoss(roofCenter, checkpoints[STOREYS].position, checkpoints[STOREYS].yaw);

/* ÉCLAT ROUGE */
// Il n'apparaît qu'une fois Satan vaincu, comme le cadre de sortie
createColorShard(martinZone, SHARD_POSITION, isBossDefeated);
const portal = martinZone.exit!;
portal.setEnabled(false);
// Satan vaincu le reste, même si l'on sort sans prendre l'éclat
let satanBeaten = false;
function isTrialDone():boolean {
    return satanBeaten || hasColor("martin");
}

/* LAVE QUI MONTE */
// Position du joueur dans le repère de la zone
function playerLocal():Vector3 {
    return getPlayerPosition().subtract(root.position);
}
// Dernier palier atteint : le joueur est posé sur une terrasse plus haute
function updateCheckpoint(player:Vector3):void {
    if( !isPlayerGrounded() ) return;
    for( let terrace = STOREYS; terrace > checkpoint; terrace-- ) {
        const { zMin, zMax, halfWidth } = terraceBounds(terrace);
        const onTerrace = Math.abs(player.y - terraceY(terrace)) < STAIR.CAP_HEIGHT
            && player.z > zMin && player.z < zMax && Math.abs(player.x) < halfWidth;
        if( onTerrace ) {
            checkpoint = terrace;
            return;
        }
    }
}
// Retour au dernier palier ; la lave redescend sous lui
function burnPlayer():void {
    const { position, yaw } = checkpoints[checkpoint];
    placePlayer(root.position.add(position), yaw);
    lavaY = Math.min(lavaY, terraceY(checkpoint) - LAVA_RISE.RESPAWN_GAP);
    burnedTime = 0;
}
// La lave monte (plus vite si le joueur la distance trop), brûle le joueur qui la touche
function updateLava(dt:number, player:Vector3):void {
    elapsed    += dt;
    burnedTime += dt;
    if( elapsed > LAVA_RISE.DELAY ) {
        const gap = player.y - lavaY;
        const speed = LAVA_RISE.SPEED + Math.max(gap - LAVA_RISE.MAX_GAP, 0) * LAVA_RISE.CATCH_UP;
        lavaY = Math.min(lavaY + speed * dt, ROOF_Y - LAVA_RISE.STOP_BELOW);
    }
    lava.position.y = lavaY;
    if( player.y < lavaY + LAVA_RISE.TOUCH ) burnPlayer();
    // Lumière, braises et fumée suivent la lave sous le joueur
    lavaLight.position.set(player.x, lavaY + LAVA_RISE.LIGHT_HEIGHT, player.z);
    emberEmitter.set(root.position.x + player.x, root.position.y + lavaY, root.position.z + player.z);
    smokeEmitter.set(root.position.x, root.position.y + lavaY, root.position.z + FRONT_Z);
}

/* ANIMATION */
// La lave coule et pulse, les baies rougeoient, les torches vacillent, Satan se balance dans sa brume,
// les éclairs illuminent le brouillard
hooksRenderLoop.set('martin.animate', (dt:number) => {
    if( activeZone !== martinZone ) return;
    time += dt;
    const player = playerLocal();
    updateCheckpoint(player);
    updateLava(dt, player);
    lavaMaterial.emissiveColor.setAll(1 + Math.sin(time * LAVA_PULSE_SPEED) * LAVA_PULSE);
    lavaGlowTexture.uOffset  = time * LAVA_FLOW.x;
    lavaGlowTexture.vOffset  = time * LAVA_FLOW.y;
    lavaCrustTexture.uOffset = time * LAVA_CRUST_FLOW.x;
    lavaCrustTexture.vOffset = time * LAVA_CRUST_FLOW.y;
    PALACE.BAY_GLOW.scaleToRef(1 + Math.sin(time * PALACE.BAY_PULSE_SPEED) * PALACE.BAY_PULSE, bayMaterial.emissiveColor);
    for( const { flame, light, phase } of torches ) {
        const flicker = 1 + (Math.sin(time * TORCH_FLICKER_SPEED + phase) * .6 + Math.sin(time * TORCH_FLICKER_SPEED * 2.3 + phase) * .4) * TORCH_FLICKER;
        light.intensity = TORCH_INTENSITY * flicker;
        flame.scaling.setAll(flicker);
    }
    // Combat contre Satan : il commence quand les diablotins du sommet sont abattus, le joueur sur le toit
    if( !isTrialDone() && checkpoint === STOREYS && roofDemons.every(isDemonDown) ) startBoss();
    // Le cadre de sortie n'est là qu'une fois Satan vaincu
    if( isBossDefeated() ) satanBeaten = true;
    portal.setEnabled(isTrialDone());
    // Éclairs, au sommet
    const flash = Math.max(updateLightning(dt, player.y > ROOF_Y - LIGHTNING.START_BELOW), getBossFlash());
    lightningLight.intensity = flash * LIGHTNING.INTENSITY;
    ATMOSPHERE.FOG_COLOR.addToRef(LIGHTNING.FOG_FLASH.scale(flash), scene.fogColor);
    scene.clearColor.set(scene.fogColor.r, scene.fogColor.g, scene.fogColor.b, 1);
});

/* ENTRÉE / SORTIE */
// À chaque entrée : lave en bas, diablotins à leur place, caméra rapprochée. Satan déjà vaincu : on arrive au sommet
martinZone.onEnter.push(() => {
    elapsed    = 0;
    burnedTime = BURNED_TIME;
    checkpoint = isTrialDone() ? STOREYS : 0;
    lavaY      = isTrialDone() ? ROOF_Y - LAVA_RISE.STOP_BELOW : LAVA_RISE.START_Y;
    martinZone.spawn.copyFrom(root.position.add(checkpoints[checkpoint].position));
    martinZone.spawnYaw = checkpoints[checkpoint].yaw;
    nextLightning = 0;
    resetDemons();
    resetBoss(isTrialDone());
    setCameraDistance(CAM_DISTANCE);
    embers.start();
    smoke.start();
    // Test : on arrive ici sans être passé par Friedrich, le pistolet est donné
    if( DEBUG.GIVE_WEAPON && !isWeaponEquipped() ) {
        weaponRoot.setEnabled(true);
        equipWeapon();
    }
});
martinZone.onExit.push(() => {
    stopBoss();
    setCameraDistance(null);
    embers.stop();
    embers.reset();
    smoke.stop();
    smoke.reset();
});

/* HUD */
// Titre, consigne, alertes ; au sommet, la sortie
hudMessages.set('martin.story', () => {
    if( activeZone !== martinZone ) return null;
    if( elapsed < INTRO_TIME ) return "Pandémonium · John Martin, 1841";
    if( burnedTime < BURNED_TIME ) return "La lave t'a rattrapé… retour au dernier palier";
    if( checkpoint === STOREYS ) {
        if( hasColor("martin") ) return "Le cadre est là : fuis l'enfer";
        if( isBossDefeated() ) return "Prends l'éclat rouge et fuis par le cadre";
        if( isBossActive() ) return null;
        return "Abats les deux diablotins qui gardent le sommet : Satan garde la sortie";
    }
    const player = playerLocal();
    if( player.y - lavaY < LAVA_RISE.WARN_GAP && elapsed > LAVA_RISE.DELAY ) return "La lave monte ! Vite, plus haut !";
    if( isDemonAttacking() ) return isWeaponEquipped() ? "[Clic] Repousse les diablotins à la peinture" : "Les diablotins te barrent la route !";
    if( elapsed < INTRO_TIME * 3 ) return "Fuis l'enfer : grimpe par les colonnes jusqu'au sommet, vers Satan";
    return null;
});
