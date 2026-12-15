import { Color3, Mesh, MeshBuilder, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { ZONES } from "../config.ts";
import { createColorShard } from "./color_shard.ts";
import { createRandom, createZone, createZoneMaterial } from "./zone.ts";

/*
    Tableau 2 — La Nuit étoilée (Vincent van Gogh) → jaune.
    Un village bleu la nuit, au pied de collines, avec son église au clocher pointu et un grand cyprès
    sombre au premier plan. Le ciel est piqué d'étoiles et d'une lune qui brillent.
    L'éclat jaune attend devant la porte de l'église. (v2 : ciel tourbillonnant, fenêtres à rallumer.)
 */

/* VARIABLES */
// Configurations
const {
    GROUND_RADIUS, GROUND_COLOR, HILL_COUNT, HILL_RING, HILL_SIZE_MIN, HILL_SIZE_MAX, HILL_COLOR,
    HOUSE_ROWS, HOUSE_Z_MIN, HOUSE_Z_MAX, HOUSE_SPACING, HOUSE_JITTER, HOUSE_GAP_RATE, HOUSE_WIDTH, HOUSE_HEIGHT, HOUSE_DEPTH,
    WALL_COLOR, ROOF_COLOR, WINDOW_GLOW, WINDOW_SIZE, ROOF_HEIGHT, ROOF_OVERHANG,
    CHURCH_POSITION, CHURCH_SIZE, SPIRE_HEIGHT, TOWER_SIZE, SHARD_POSITION,
    CYPRESS_POSITION, CYPRESS_HEIGHT, CYPRESS_RADIUS, CYPRESS_COLOR,
    STAR_COUNT, STAR_RADIUS, STAR_Y_MIN, STAR_Y_MAX, STAR_SIZE, STAR_GLOW, MOON_POSITION, MOON_SIZE, MOON_GLOW,
    SEED
} = ZONES.VANGOGH;
const random = createRandom(SEED);

/* ZONE */
export const vangoghZone = createZone(ZONES.VANGOGH);
const root = vangoghZone.root;

/* MATÉRIAUX */
const wallMaterial   = createZoneMaterial("vangogh.wallMaterial", WALL_COLOR);
const roofMaterial   = createZoneMaterial("vangogh.roofMaterial", ROOF_COLOR);
const windowMaterial = createZoneMaterial("vangogh.windowMaterial", Color3.Black(), WINDOW_GLOW);
// Ciel : lumière pure, que le brouillard ne mange pas
const skyMaterial = createZoneMaterial("vangogh.starMaterial", Color3.Black(), STAR_GLOW);
skyMaterial.disableLighting = true;
skyMaterial.fogEnabled      = false;
const moonMaterial = createZoneMaterial("vangogh.moonMaterial", Color3.Black(), MOON_GLOW);
moonMaterial.disableLighting = true;
moonMaterial.fogEnabled      = false;

/* OUTILS */
// Toit à deux pentes : triangle (largeur, hauteur) extrudé sur une profondeur, centré, base en y = 0
function createRoof(name:string, width:number, height:number, depth:number):Mesh {
    const shape = [new Vector3(-width / 2, 0, 0), new Vector3(0, height, 0), new Vector3(width / 2, 0, 0), new Vector3(-width / 2, 0, 0)];
    const path  = [new Vector3(0, 0, -depth / 2), new Vector3(0, 0, depth / 2)];
    const roof = MeshBuilder.ExtrudeShape(name, { shape, path, cap:Mesh.CAP_ALL, sideOrientation:Mesh.DOUBLESIDE }, scene);
    roof.material = roofMaterial;
    return roof;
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

/* MAISONS */
// Une maison : murs, toit en prisme, deux fenêtres allumées en façade (-Z local) ; fusionnée en modèle
function createHouseModel():Mesh {
    const walls = MeshBuilder.CreateBox("vangogh.house.walls", { width:HOUSE_WIDTH, height:HOUSE_HEIGHT, depth:HOUSE_DEPTH }, scene);
    walls.position.y = HOUSE_HEIGHT / 2;
    walls.material   = wallMaterial;
    const roof = createRoof("vangogh.house.roof", HOUSE_WIDTH * ROOF_OVERHANG, ROOF_HEIGHT, HOUSE_DEPTH * ROOF_OVERHANG);
    roof.position.y = HOUSE_HEIGHT;
    const windows = [-1, 1].map(side => {
        const window = MeshBuilder.CreatePlane("vangogh.house.window", { size:WINDOW_SIZE }, scene);
        window.position.set(side * HOUSE_WIDTH / 4, HOUSE_HEIGHT * .55, -HOUSE_DEPTH / 2 - .01);
        window.material = windowMaterial;
        return window;
    });
    const model = Mesh.MergeMeshes([walls, roof, ...windows], true, true, undefined, false, true)!;
    model.name      = "vangogh.house";
    model.isVisible = false;
    model.parent    = root;
    return model;
}
const houseModel = createHouseModel();
// Rangées de maisons le long de la rue, façades tournées vers elle, avec quelques trous
let houseIndex = 0;
for( const rowX of HOUSE_ROWS ) {
    for( let z = HOUSE_Z_MIN; z <= HOUSE_Z_MAX; z += HOUSE_SPACING ) {
        if( random() < HOUSE_GAP_RATE ) continue;
        const house = houseModel.createInstance(`vangogh.house.${houseIndex++}`);
        house.position.set(rowX + (random() - .5) * HOUSE_JITTER, 0, z + (random() - .5) * HOUSE_JITTER);
        house.rotation.y      = Math.sign(rowX) * Math.PI / 2; // Façade (-Z local) vers la rue
        house.checkCollisions = true;
        house.parent          = root;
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
// Porte éclairée au pied de la tour
const door = MeshBuilder.CreatePlane("vangogh.church.door", { width:WINDOW_SIZE * 1.6, height:WINDOW_SIZE * 3 }, scene);
door.position.copyFrom(CHURCH_POSITION).addInPlaceFromFloats(0, WINDOW_SIZE * 1.5, -CHURCH_SIZE.z / 2 - TOWER_SIZE.z / 2 - .01);
door.material = windowMaterial;
for( const part of [nave, naveRoof, tower, spire, door] ) {
    part.checkCollisions = part !== door;
    part.parent          = root;
}

/* CYPRÈS */
// Grande flamme sombre au premier plan
const cypress = MeshBuilder.CreateCylinder("vangogh.cypress", { diameterTop:0, diameterBottom:CYPRESS_RADIUS * 2, height:CYPRESS_HEIGHT, tessellation:9 }, scene);
cypress.position.copyFrom(CYPRESS_POSITION).addInPlaceFromFloats(0, CYPRESS_HEIGHT / 2, 0);
cypress.material        = createZoneMaterial("vangogh.cypressMaterial", CYPRESS_COLOR);
cypress.checkCollisions = true;
cypress.parent          = root;

/* CIEL */
// Étoiles lumineuses en instances, sur une large couronne au-dessus du village
const starModel = MeshBuilder.CreateSphere("vangogh.star", { diameter:STAR_SIZE, segments:6 }, scene);
starModel.material   = skyMaterial;
starModel.isVisible  = false;
starModel.isPickable = false;
starModel.parent     = root;
for( let i = 0; i < STAR_COUNT; i++ ) {
    const angle = random() * Math.PI * 2;
    const star = starModel.createInstance(`vangogh.star.${i}`);
    star.position.set(Math.sin(angle) * STAR_RADIUS, STAR_Y_MIN + random() * (STAR_Y_MAX - STAR_Y_MIN), Math.cos(angle) * STAR_RADIUS);
    star.scaling.setAll(.5 + random());
    star.isPickable = false;
    star.parent     = root;
}
// Lune
const moon = MeshBuilder.CreateSphere("vangogh.moon", { diameter:MOON_SIZE, segments:16 }, scene);
moon.position.copyFrom(MOON_POSITION);
moon.material   = moonMaterial;
moon.isPickable = false;
moon.parent     = root;

/* ÉCLAT JAUNE */
createColorShard(vangoghZone, SHARD_POSITION);
