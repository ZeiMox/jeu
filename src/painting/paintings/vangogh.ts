import { type AbstractMesh, Color3, type InstancedMesh, Mesh, MeshBuilder, PointLight, type StandardMaterial, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { ZONES } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { hasColor } from "../game/color_progress.ts";
import { hudMessages } from "../hud.ts";
import { createColorShard } from "./color_shard.ts";
import { createSwirlSky } from "./swirl_sky.ts";
import { activeZone, createRandom, createZone, createZoneMaterial } from "./zone.ts";

/*
    Tableau 2 — La Nuit étoilée (Vincent van Gogh) → jaune.
    Un village bleu la nuit, au pied de collines, avec son église au clocher pointu et un grand cyprès
    en flammes sombres au premier plan. Le ciel tourbillonne (shader), étoiles et lune rayonnent.
    Les fenêtres des maisons de la rue sont éteintes : on les rallume en tirant dessus au pistolet,
    et de vraies lumières s'allument dans la rue. Toutes rallumées → l'église s'illumine et l'éclat jaune apparaît.
 */

/* TYPES */
// Une maison de la rue, dont on rallume les fenêtres
type StreetHouse = { house:InstancedMesh, windows:Mesh, material:StandardMaterial, lit:boolean, glow:number, pair:number };

/* VARIABLES */
// Configurations
const {
    GROUND_RADIUS, GROUND_COLOR, HILL_COUNT, HILL_RING, HILL_SIZE_MIN, HILL_SIZE_MAX, HILL_COLOR,
    STREET_ROWS, BACK_ROWS, HOUSE_Z_MIN, HOUSE_Z_MAX, HOUSE_SPACING, HOUSE_JITTER, HOUSE_GAP_RATE, HOUSE_SCALE_MIN, HOUSE_SCALE_MAX,
    HOUSE_WIDTH, HOUSE_HEIGHT, HOUSE_DEPTH, WALL_COLOR, ROOF_COLOR, WINDOW_DARK, WINDOW_GLOW, WINDOW_FADE, WINDOW_SIZE, WINDOW_OFFSET,
    ROOF_HEIGHT, ROOF_OVERHANG, STREET_LIGHT_Y, STREET_LIGHT_COLOR, STREET_LIGHT_INTENSITY, STREET_LIGHT_RANGE,
    OUTLINE_COLOR, OUTLINE_WIDTH, CHURCH_POSITION, CHURCH_SIZE, SPIRE_HEIGHT, TOWER_SIZE, SHARD_POSITION,
    CYPRESS_POSITION, CYPRESS_HEIGHT, CYPRESS_RADIUS, CYPRESS_FLAMES, CYPRESS_SPREAD, CYPRESS_WAVES, CYPRESS_TWIST,
    CYPRESS_COLOR, CYPRESS_LIGHT, FAR_HILLS, FAR_HILL_SEGMENTS,
    SKY, VORTICES, STAR_COUNT, STAR_AZIMUTH, STAR_HEIGHT_MIN, STAR_HEIGHT_MAX, STAR_SIZE_MIN, STAR_SIZE_MAX, MOON_DIRECTION, MOON_SIZE,
    SEED
} = ZONES.VANGOGH;
const random = createRandom(SEED);
// États
const streetHouses:StreetHouse[] = [];
let litCount   = 0;
let churchGlow = 0;
let skyTime    = 0;

/* ZONE */
export const vangoghZone = createZone(ZONES.VANGOGH);
const root = vangoghZone.root;

/* MATÉRIAUX */
const wallMaterial = createZoneMaterial("vangogh.wallMaterial", WALL_COLOR);
const roofMaterial = createZoneMaterial("vangogh.roofMaterial", ROOF_COLOR);
// Porte de l'église : éteinte tant que le village ne s'est pas rallumé
const doorMaterial = createZoneMaterial("vangogh.doorMaterial", Color3.Black(), WINDOW_DARK.clone());

/* OUTILS */
// Toit à deux pentes : triangle (largeur, hauteur) extrudé sur une profondeur, centré, base en y = 0
function createRoof(name:string, width:number, height:number, depth:number):Mesh {
    const shape = [new Vector3(-width / 2, 0, 0), new Vector3(0, height, 0), new Vector3(width / 2, 0, 0), new Vector3(-width / 2, 0, 0)];
    const path  = [new Vector3(0, 0, -depth / 2), new Vector3(0, 0, depth / 2)];
    const roof = MeshBuilder.ExtrudeShape(name, { shape, path, cap:Mesh.CAP_ALL, sideOrientation:Mesh.DOUBLESIDE }, scene);
    roof.material = roofMaterial;
    return roof;
}
// Contour sombre façon trait de pinceau
function outline(mesh:Mesh):void {
    mesh.renderOutline = true;
    mesh.outlineColor  = OUTLINE_COLOR;
    mesh.outlineWidth  = OUTLINE_WIDTH;
}

/* SOL ET COLLINES */
// Disque de terre bleu sombre (une chute hors du bord ramène au dernier point sûr)
const ground = MeshBuilder.CreateCylinder("vangogh.ground", { diameter:GROUND_RADIUS * 2, height:1, tessellation:48 }, scene);
ground.position.y      = -.5;
ground.material        = createZoneMaterial("vangogh.groundMaterial", GROUND_COLOR);
ground.checkCollisions = true;
ground.parent          = root;
// Collines rondes au bord du village
const hillModel = MeshBuilder.CreateSphere("vangogh.hill", { diameter:1, segments:12 }, scene);
hillModel.material  = createZoneMaterial("vangogh.hillMaterial", HILL_COLOR);
hillModel.isVisible = false;
hillModel.parent    = root;
for( let i = 0; i < HILL_COUNT; i++ ) {
    const angle = (i + random() * .5) / HILL_COUNT * Math.PI * 2;
    const size  = HILL_SIZE_MIN + random() * (HILL_SIZE_MAX - HILL_SIZE_MIN);
    const hill = hillModel.createInstance(`vangogh.hill.${i}`);
    hill.position.set(Math.sin(angle) * HILL_RING, 0, Math.cos(angle) * HILL_RING);
    hill.scaling.set(size, size * .45, size);
    hill.checkCollisions = true;
    hill.parent          = root;
}
// Collines bleues au loin : silhouette ondulée en anneau, couleur plate que le brouillard ne mange pas
{
    const { DISTANCE, HEIGHT_MIN, HEIGHT_MAX, COLOR } = FAR_HILLS;
    const phases = [random(), random()].map(p => p * Math.PI * 2);
    const bottom:Vector3[] = [];
    const top:Vector3[]    = [];
    for( let s = 0; s <= FAR_HILL_SEGMENTS; s++ ) {
        const angle = s / FAR_HILL_SEGMENTS * Math.PI * 2;
        const wave = (Math.sin(angle * 4 + phases[0]) * .6 + Math.sin(angle * 9 + phases[1]) * .4 + 1) / 2;
        const x = Math.sin(angle) * DISTANCE;
        const z = Math.cos(angle) * DISTANCE;
        bottom.push(new Vector3(x, -2, z));
        top.push(new Vector3(x, HEIGHT_MIN + wave * (HEIGHT_MAX - HEIGHT_MIN), z));
    }
    const farHills = MeshBuilder.CreateRibbon("vangogh.farHills", { pathArray:[bottom, top], sideOrientation:Mesh.DOUBLESIDE }, scene);
    const material = createZoneMaterial("vangogh.farHillsMaterial", Color3.Black(), COLOR);
    material.disableLighting = true;
    material.fogEnabled      = false;
    farHills.material   = material;
    farHills.isPickable = false;
    farHills.parent     = root;
}

/* MAISONS */
// Corps d'une maison (murs + toit), sans fenêtres : modèle commun à toutes, en instances
function createHouseModel():Mesh {
    const walls = MeshBuilder.CreateBox("vangogh.house.walls", { width:HOUSE_WIDTH, height:HOUSE_HEIGHT, depth:HOUSE_DEPTH }, scene);
    walls.position.y = HOUSE_HEIGHT / 2;
    walls.material   = wallMaterial;
    const roof = createRoof("vangogh.house.roof", HOUSE_WIDTH * ROOF_OVERHANG, ROOF_HEIGHT, HOUSE_DEPTH * ROOF_OVERHANG);
    roof.position.y = HOUSE_HEIGHT;
    const model = Mesh.MergeMeshes([walls, roof], true, true, undefined, false, true)!;
    model.name      = "vangogh.house";
    model.isVisible = false;
    model.parent    = root;
    outline(model);
    return model;
}
const houseModel = createHouseModel();
// Une maison placée (façade -Z local tournée vers la rue), de taille un peu variable
function placeHouse(name:string, x:number, z:number):InstancedMesh {
    const house = houseModel.createInstance(name);
    house.position.set(x + (random() - .5) * HOUSE_JITTER, 0, z + (random() - .5) * HOUSE_JITTER);
    house.rotation.y = Math.sign(x) * Math.PI / 2;
    house.scaling.setAll(HOUSE_SCALE_MIN + random() * (HOUSE_SCALE_MAX - HOUSE_SCALE_MIN));
    house.checkCollisions = true;
    house.parent          = root;
    return house;
}
// Fenêtres d'une maison de la rue : deux carreaux sur la façade, un matériau propre (éteint au départ)
function createWindows(name:string, house:InstancedMesh):{ windows:Mesh, material:StandardMaterial } {
    const panes = [-1, 1].map(side => {
        const pane = MeshBuilder.CreatePlane(`${name}.pane`, { size:WINDOW_SIZE }, scene);
        pane.position.set(side * HOUSE_WIDTH / 4, HOUSE_HEIGHT * .55, -HOUSE_DEPTH / 2 - WINDOW_OFFSET);
        return pane;
    });
    const windows = Mesh.MergeMeshes(panes, true, true)!;
    windows.name = name;
    const material = createZoneMaterial(`${name}.material`, Color3.Black(), WINDOW_DARK.clone());
    material.backFaceCulling = false; // Le carreau se voit quel que soit le sens de ses faces
    windows.material = material;
    windows.parent   = house;
    return { windows, material };
}
// Rangées de la rue : une maison à chaque emplacement, face à face deux à deux ; une lumière par paire
const streetLights:PointLight[] = [];
for( let z = HOUSE_Z_MIN, pair = 0; z <= HOUSE_Z_MAX; z += HOUSE_SPACING, pair++ ) {
    for( const rowX of STREET_ROWS ) {
        const name = `vangogh.streetHouse.${streetHouses.length}`;
        const house = placeHouse(name, rowX, z);
        const { windows, material } = createWindows(`${name}.windows`, house);
        streetHouses.push({ house, windows, material, lit:false, glow:0, pair });
    }
    // Lumière toujours active, d'intensité nulle tant que la paire est éteinte (pas de recompilation des shaders)
    const light = new PointLight(`vangogh.streetLight.${pair}`, new Vector3(0, STREET_LIGHT_Y, z), scene);
    light.diffuse   = STREET_LIGHT_COLOR;
    light.specular  = Color3.Black();
    light.intensity = 0;
    light.range     = STREET_LIGHT_RANGE;
    light.parent    = root;
    streetLights.push(light);
}
// Rangées du fond : maisons aveugles, avec quelques trous
let backIndex = 0;
for( const rowX of BACK_ROWS ) {
    for( let z = HOUSE_Z_MIN; z <= HOUSE_Z_MAX; z += HOUSE_SPACING ) {
        if( random() < HOUSE_GAP_RATE ) continue;
        placeHouse(`vangogh.backHouse.${backIndex++}`, rowX, z);
    }
}

/* ÉGLISE */
// Nef, tour carrée et clocher pointu, au bout de la rue
const nave = MeshBuilder.CreateBox("vangogh.church.nave", { width:CHURCH_SIZE.x, height:CHURCH_SIZE.y, depth:CHURCH_SIZE.z }, scene);
nave.position.copyFrom(CHURCH_POSITION).addInPlaceFromFloats(0, CHURCH_SIZE.y / 2, 0);
nave.material = wallMaterial;
const naveRoof = createRoof("vangogh.church.roof", CHURCH_SIZE.x * ROOF_OVERHANG, ROOF_HEIGHT * 1.5, CHURCH_SIZE.z);
naveRoof.position.copyFrom(CHURCH_POSITION).addInPlaceFromFloats(0, CHURCH_SIZE.y, 0);
const tower = MeshBuilder.CreateBox("vangogh.church.tower", { width:TOWER_SIZE.x, height:TOWER_SIZE.y, depth:TOWER_SIZE.z }, scene);
tower.position.copyFrom(CHURCH_POSITION).addInPlaceFromFloats(0, TOWER_SIZE.y / 2, -CHURCH_SIZE.z / 2);
tower.material = wallMaterial;
const spire = MeshBuilder.CreateCylinder("vangogh.church.spire", { diameterTop:0, diameterBottom:TOWER_SIZE.x * 1.3, height:SPIRE_HEIGHT, tessellation:4 }, scene);
spire.position.copyFrom(tower.position).addInPlaceFromFloats(0, (TOWER_SIZE.y + SPIRE_HEIGHT) / 2, 0);
spire.rotation.y = Math.PI / 4;
spire.material   = roofMaterial;
// Porte au pied de la tour, qui s'illumine quand tout le village est rallumé
const door = MeshBuilder.CreatePlane("vangogh.church.door", { width:WINDOW_SIZE * 1.6, height:WINDOW_SIZE * 3 }, scene);
door.position.copyFrom(CHURCH_POSITION).addInPlaceFromFloats(0, WINDOW_SIZE * 1.5, -CHURCH_SIZE.z / 2 - TOWER_SIZE.z / 2 - WINDOW_OFFSET);
door.material = doorMaterial;
for( const part of [nave, naveRoof, tower, spire, door] ) {
    part.checkCollisions = part !== door;
    part.parent          = root;
    if( part !== door ) outline(part);
}

/* CYPRÈS */
// Une flamme : profil ondulé qui s'affine vers le haut, tourné autour de l'axe, puis torsadé
function createFlame(name:string, height:number, radius:number, phase:number):Mesh {
    const steps = 24;
    const shape:Vector3[] = [];
    for( let i = 0; i <= steps; i++ ) {
        const t = i / steps;
        const wave = .78 + .22 * Math.sin(t * CYPRESS_WAVES * Math.PI * 2 + phase);
        const r = radius * Math.pow(1 - t, .75) * wave * (.6 + .4 * Math.min(t * 8, 1));
        shape.push(new Vector3(r, t * height, 0));
    }
    const flame = MeshBuilder.CreateLathe(name, { shape, tessellation:9 }, scene);
    // Torsion : chaque sommet tourne autour de l'axe selon sa hauteur ; touches de vert plus clair
    const positions = flame.getVerticesData("position")!;
    const colors:number[] = [];
    for( let i = 0; i < positions.length; i += 3 ) {
        const angle = positions[i + 1] * CYPRESS_TWIST;
        const x = positions[i];
        const z = positions[i + 2];
        positions[i]     = x * Math.cos(angle) - z * Math.sin(angle);
        positions[i + 2] = x * Math.sin(angle) + z * Math.cos(angle);
        const shade = Color3.Lerp(CYPRESS_COLOR, CYPRESS_LIGHT, random() * random());
        colors.push(shade.r, shade.g, shade.b, 1);
    }
    flame.updateVerticesData("position", positions);
    flame.setVerticesData("color", colors);
    return flame;
}
// Bouquet de flammes autour du tronc, la plus haute au centre ; fusionné en un seul mesh à facettes
const flames = Array.from({ length:CYPRESS_FLAMES }, (_, i) => {
    const center = i === 0;
    const angle  = i / (CYPRESS_FLAMES - 1) * Math.PI * 2;
    const spread = center ? 0 : CYPRESS_SPREAD * (.7 + random() * .3);
    const flame = createFlame(`vangogh.cypress.flame.${i}`,
        CYPRESS_HEIGHT * (center ? 1 : .55 + random() * .3), CYPRESS_RADIUS * (center ? 1 : .6), random() * Math.PI * 2);
    flame.position.set(Math.cos(angle) * spread, 0, Math.sin(angle) * spread);
    return flame;
});
const cypress = Mesh.MergeMeshes(flames, true, true)!;
cypress.name = "vangogh.cypress";
cypress.convertToFlatShadedMesh();
cypress.position.copyFrom(CYPRESS_POSITION);
cypress.material        = createZoneMaterial("vangogh.cypressMaterial", Color3.White());
cypress.checkCollisions = true;
cypress.parent          = root;
outline(cypress);

/* CIEL */
// Étoiles tirées au hasard devant le village
const stars = Array.from({ length:STAR_COUNT }, () => {
    const azimuth = (random() * 2 - 1) * STAR_AZIMUTH;
    return {
        direction: new Vector3(Math.sin(azimuth), STAR_HEIGHT_MIN + random() * (STAR_HEIGHT_MAX - STAR_HEIGHT_MIN), Math.cos(azimuth)),
        size     : STAR_SIZE_MIN + random() * (STAR_SIZE_MAX - STAR_SIZE_MIN),
    };
});
const sky = createSwirlSky("vangogh.sky", root, {
    diameter:SKY.DIAMETER, top:SKY.TOP, horizon:SKY.HORIZON, stroke:SKY.STROKE, light:SKY.LIGHT,
    starColor:SKY.STAR_COLOR, moonColor:SKY.MOON_COLOR, scale:SKY.SCALE, stripes:SKY.STRIPES, drift:SKY.DRIFT,
    vortices:VORTICES.map(({ DIRECTION, RADIUS, STRENGTH, SPIN }) => ({ direction:DIRECTION, radius:RADIUS, strength:STRENGTH, spin:SPIN })),
    stars,
    moon:{ direction:MOON_DIRECTION, size:MOON_SIZE },
});

/* ÉCLAT JAUNE */
// Il n'apparaît devant l'église qu'une fois toutes les fenêtres rallumées
function isVillageLit():boolean {
    return litCount === streetHouses.length;
}
createColorShard(vangoghZone, SHARD_POSITION, isVillageLit);

/* MISE À JOUR */
// Ciel qui tourne, fenêtres et lumières qui s'allument doucement, porte de l'église
hooksRenderLoop.set('vangogh.update', (dt:number) => {
    if( activeZone !== vangoghZone ) return;
    skyTime += dt;
    sky.setTime(skyTime);
    const pairGlow = streetLights.map(() => 0);
    for( const street of streetHouses ) {
        street.glow = Math.min(street.glow + (street.lit ? dt / WINDOW_FADE : 0), 1);
        Color3.LerpToRef(WINDOW_DARK, WINDOW_GLOW, street.glow, street.material.emissiveColor);
        pairGlow[street.pair] += street.glow / 2;
    }
    streetLights.forEach((light, i) => light.intensity = pairGlow[i] * STREET_LIGHT_INTENSITY);
    churchGlow = Math.min(churchGlow + (isVillageLit() ? dt / WINDOW_FADE : 0), 1);
    Color3.LerpToRef(WINDOW_DARK, WINDOW_GLOW, churchGlow, doorMaterial.emissiveColor);
});

/* HUD */
// Objectif du tableau, tant que la couleur n'est pas ramassée
hudMessages.set('vangogh.windows', () => {
    if( activeZone !== vangoghZone || hasColor("vangogh") ) return null;
    if( isVillageLit() ) return "L'église s'est illuminée : l'éclat jaune vous attend";
    return `[Clic] Rallumer les fenêtres du village : ${litCount} / ${streetHouses.length}`;
});

/* CONTRÔLES */
// Un tir de peinture touche une maison de la rue (ou ses fenêtres) : ses fenêtres se rallument
export function lightHouseHit(mesh:AbstractMesh):void {
    const street = streetHouses.find(entry => entry.house === mesh || entry.windows === mesh);
    if( !street || street.lit ) return;
    street.lit = true;
    litCount++;
}
