import {
    type AbstractMesh, Color3, Color4, type InstancedMesh, Mesh, MeshBuilder, PointLight, Scalar, StandardMaterial, TransformNode,
    Vector3, VertexBuffer, VertexData
} from "@babylonjs/core";
import { scene } from "../base.ts";
import { DEBUG, WEAPON, ZONES } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { hasColor } from "../game/color_progress.ts";
import { hudMessages } from "../hud.ts";
import { type Shot, equipWeapon, isWeaponEquipped, setWeaponModes, weaponRoot } from "../weapon.ts";
import { createColorShard } from "./color_shard.ts";
import { createSwirlSky } from "./swirl_sky.ts";
import { activeZone, createRandom, createZone, createZoneMaterial } from "./zone.ts";

/*
    Tableau 2 — La Nuit étoilée (Vincent van Gogh, 1889) → jaune.
    Une œuvre très personnelle : le tumulte intérieur du peintre face à l'immensité du ciel.
    En entrant, on reconnaît le tableau : le village bleu, l'église, le cyprès en flammes, le ciel qui tourbillonne.
    Puis tout se fige : il ne reste qu'une toile écrue, à peine esquissée. Le pistolet lui redonne vie,
    là où l'on tire et comme on veut, sans modèle à recopier :
    - Tourbillon : le ciel tourne autour du point visé ; les maisons, l'église, le cyprès ondulent ; le sol ondoie ;
    - Étoile : une étoile naît dans le ciel ; ailleurs, une petite étoile se pose et les fenêtres s'allument ;
    - Couleur : une touche de la couleur de la palette, qui s'étale dans le ciel ou colore ce qu'elle touche.
    On se promène librement. Au bout de deux minutes, l'éclat jaune apparaît près du cadre : on part quand on veut.
 */

/* TYPES */
// Un élément du village qui peut reprendre vie : couleur, vie, ondulation
type Paintable = {
    pivot      : TransformNode,        // Ce qui ondule
    baseRotation: Vector3,
    baseScaling : Vector3,
    aliveColor : Color3,               // Couleur vivante (celle du tableau, ou la dernière peinte)
    life       : number,               // 0 : figé, 1 : vivant
    lifeTarget : number,
    sway       : number,               // Ondulation (tourbillon), 0 à 1
    swayTarget : number,
    phase      : number,
    windows    : WindowSet | null,     // Fenêtres qui s'allument (maisons de la rue, église)
    show       : (life:number, color:Color3) => void, // Affiche la couleur pour une vie donnée
};
type WindowSet = { material:StandardMaterial, lit:boolean, glow:number, light:number };
type Wave = { x:number, z:number, strength:number };

/* VARIABLES */
// Configurations
const {
    GROUND_RADIUS, GROUND_COLOR, HILL_COUNT, HILL_RING, HILL_SIZE_MIN, HILL_SIZE_MAX, HILL_ALIVE,
    STREET_ROWS, BACK_ROWS, HOUSE_Z_MIN, HOUSE_Z_MAX, HOUSE_SPACING, HOUSE_JITTER, HOUSE_GAP_RATE, HOUSE_SCALE_MIN, HOUSE_SCALE_MAX,
    HOUSE_WIDTH, HOUSE_HEIGHT, HOUSE_DEPTH, WALL_COLOR, WINDOW_DARK, WINDOW_GLOW, WINDOW_FADE, WINDOW_SIZE, WINDOW_OFFSET,
    ROOF_HEIGHT, ROOF_OVERHANG, STREET_LIGHT_Y, STREET_LIGHT_COLOR, STREET_LIGHT_INTENSITY, STREET_LIGHT_RANGE,
    OUTLINE_COLOR, OUTLINE_WIDTH, CHURCH_POSITION, CHURCH_SIZE, SPIRE_HEIGHT, TOWER_SIZE, SHARD_POSITION,
    CYPRESS_POSITION, CYPRESS_HEIGHT, CYPRESS_RADIUS, CYPRESS_FLAMES, CYPRESS_SPREAD, CYPRESS_WAVES, CYPRESS_TWIST,
    CYPRESS_COLOR, CYPRESS_SHADE_MIN, CYPRESS_SHADE_MAX, FAR_HILLS, FAR_HILL_SEGMENTS,
    SKY, VORTICES, STAR_COUNT, STAR_AZIMUTH, STAR_HEIGHT_MIN, STAR_HEIGHT_MAX, STAR_SIZE_MIN, STAR_SIZE_MAX, MOON_DIRECTION, MOON_SIZE,
    DEAD, INTRO_HOLD, INTRO_DRAIN, HINT_TIME, EXIT_TIME, LIFE_SHOTS, REVIVE_SPEED,
    SKY_PAINT, SKY_VORTEX, SKY_STAR, GROUND_SUBDIVISIONS, GROUND_PAINT_RADIUS, GROUND_WAVES, SWAY, STICKERS,
    SEED
} = ZONES.VANGOGH;
const random = createRandom(SEED);
// États
const paintables:Paintable[] = [];
const paintableByMesh = new Map<AbstractMesh, Paintable>(); // Mesh touchée → élément
let time        = 0;   // Temps (ondulations, scintillement)
let introTime   = 0;   // Depuis l'entrée dans le tableau
let alive       = 1;   // Vie de tout le tableau (intro), 1 puis 0
let shotsLanded = 0;   // Tirs reçus par le tableau (l'atmosphère de la nuit revient avec eux)
let paintedTime = 0;   // Temps passé dans le tableau (cumulé)
let done        = false; // Deux minutes passées : éclat et sortie
let doneTime    = 0;   // Depuis que c'est le cas (message)

/* ZONE */
export const vangoghZone = createZone(ZONES.VANGOGH);
const root = vangoghZone.root;
// Atmosphère propre (copie) : elle glisse de la toile figée vers la nuit, au fil des tirs
const atmosphere = {
    ...ZONES.VANGOGH.ATMOSPHERE,
    FOG_COLOR     : ZONES.VANGOGH.ATMOSPHERE.FOG_COLOR.clone(),
    AMBIENT_SKY   : ZONES.VANGOGH.ATMOSPHERE.AMBIENT_SKY.clone(),
    AMBIENT_GROUND: ZONES.VANGOGH.ATMOSPHERE.AMBIENT_GROUND.clone(),
};
vangoghZone.atmosphere = atmosphere;

/* MATÉRIAUX */
// Maisons et collines : blancs, la couleur vient de chaque instance ; toits plus sombres
const wallMaterial = createZoneMaterial("vangogh.wallMaterial", Color3.White());
const roofMaterial = createZoneMaterial("vangogh.roofMaterial", new Color3(DEAD.ROOF_SHADE, DEAD.ROOF_SHADE, DEAD.ROOF_SHADE));
// Église : ses propres matériaux (elle se peint d'un bloc)
const churchWallMaterial = createZoneMaterial("vangogh.church.wallMaterial", DEAD.HOUSE.clone());
const churchRoofMaterial = createZoneMaterial("vangogh.church.roofMaterial", DEAD.HOUSE.scale(DEAD.ROOF_SHADE));
// Porte de l'église : elle s'allume comme une fenêtre
const doorMaterial = createZoneMaterial("vangogh.doorMaterial", Color3.Black(), WINDOW_DARK.clone());

/* OUTILS */
// Toit à deux pentes : triangle (largeur, hauteur) extrudé sur une profondeur, centré, base en y = 0
function createRoof(name:string, width:number, height:number, depth:number, material:StandardMaterial):Mesh {
    const shape = [new Vector3(-width / 2, 0, 0), new Vector3(0, height, 0), new Vector3(width / 2, 0, 0), new Vector3(-width / 2, 0, 0)];
    const path  = [new Vector3(0, 0, -depth / 2), new Vector3(0, 0, depth / 2)];
    const roof = MeshBuilder.ExtrudeShape(name, { shape, path, cap:Mesh.CAP_ALL, sideOrientation:Mesh.DOUBLESIDE }, scene);
    roof.material = material;
    return roof;
}
// Contour sombre façon trait de pinceau
function outline(mesh:Mesh):void {
    mesh.renderOutline = true;
    mesh.outlineColor  = OUTLINE_COLOR;
    mesh.outlineWidth  = OUTLINE_WIDTH;
}
// Couleur d'instance (maisons, collines)
function setInstanceColor(instance:InstancedMesh, color:Color3):void {
    (instance.instancedBuffers.color as Color4).set(color.r, color.g, color.b, 1);
}
// Enregistre un élément du village qui peut reprendre vie
function addPaintable(pivot:TransformNode, meshes:AbstractMesh[], aliveColor:Color3, show:Paintable["show"], windows:WindowSet | null = null):Paintable {
    const paintable:Paintable = {
        pivot, baseRotation:pivot.rotation.clone(), baseScaling:pivot.scaling.clone(),
        aliveColor:aliveColor.clone(), life:0, lifeTarget:0, sway:0, swayTarget:0, phase:random() * Math.PI * 2, windows, show,
    };
    paintables.push(paintable);
    for( const mesh of meshes ) paintableByMesh.set(mesh, paintable);
    return paintable;
}
// Couleur affichée d'un élément pour une vie donnée : de la couleur figée vers sa couleur vivante
const showColor = new Color3();
function mixColor(dead:Color3, paintable:Paintable, life:number):Color3 {
    Color3.LerpToRef(dead, paintable.aliveColor, life, showColor);
    return showColor;
}

/* SOL */
// Collision : un disque plat invisible. Visuel : une grille fine dont on peint les sommets et que les tourbillons font onduler
const groundCollider = MeshBuilder.CreateCylinder("vangogh.groundCollider", { diameter:GROUND_RADIUS * 2, height:1, tessellation:48 }, scene);
groundCollider.position.y      = -.5;
groundCollider.isVisible       = false;
groundCollider.checkCollisions = true;
groundCollider.parent          = root;
const ground = MeshBuilder.CreateGround("vangogh.ground", {
    width:GROUND_RADIUS * 2 + 4, height:GROUND_RADIUS * 2 + 4, subdivisions:GROUND_SUBDIVISIONS, updatable:true,
}, scene);
ground.material = createZoneMaterial("vangogh.groundMaterial", Color3.White());
ground.parent   = root;
const groundPositions = ground.getVerticesData(VertexBuffer.PositionKind)!;
const groundIndices   = ground.getIndices()!;
const groundNormals   = ground.getVerticesData(VertexBuffer.NormalKind)!;
const groundCount     = groundPositions.length / 3;
const groundRest      = Float32Array.from(groundPositions);              // Hauteur au repos (bord enfoncé)
const groundLife      = new Float32Array(groundCount);                   // Vie de chaque sommet
const groundPaint     = new Float32Array(groundCount * 3);               // Couleur vivante de chaque sommet
const groundShade     = Float32Array.from({ length:groundCount }, () => .88 + random() * .24); // Touches irrégulières
const groundColors    = new Float32Array(groundCount * 4);
for( let v = 0; v < groundCount; v++ ) {
    // Au-delà du disque, le sol plonge sous les collines
    if( Math.hypot(groundRest[v * 3], groundRest[v * 3 + 2]) > GROUND_RADIUS ) groundRest[v * 3 + 1] = -1.5;
    groundPositions[v * 3 + 1] = groundRest[v * 3 + 1];
    groundPaint.set(GROUND_COLOR.asArray(), v * 3);
}
ground.setVerticesData(VertexBuffer.ColorKind, groundColors, true);
let groundDirty = true;
const waves:Wave[] = [];
// Couleur des sommets selon leur vie (et celle de tout le tableau)
function paintGround():void {
    for( let v = 0; v < groundCount; v++ ) {
        const life = Math.max(alive, groundLife[v]);
        const shade = groundShade[v];
        for( let c = 0; c < 3; c++ ) {
            groundColors[v * 4 + c] = Scalar.Lerp(DEAD.GROUND.asArray()[c], groundPaint[v * 3 + c], life) * shade;
        }
        groundColors[v * 4 + 3] = 1;
    }
    ground.updateVerticesData(VertexBuffer.ColorKind, groundColors);
    groundDirty = false;
}
// Touche de couleur au sol autour d'un point (local), bord irrégulier ; color null : la couleur reste, seule la vie revient
function paintGroundAt(x:number, z:number, radius:number, color:Color3 | null, strength:number = 1):void {
    for( let v = 0; v < groundCount; v++ ) {
        const distance = Math.hypot(groundRest[v * 3] - x, groundRest[v * 3 + 2] - z) / (radius * (.75 + groundShade[v]));
        if( distance >= 1 ) continue;
        const amount = Math.min((1 - distance) * 2.5, 1) * strength;
        groundLife[v] = Math.max(groundLife[v], amount);
        if( color ) for( let c = 0; c < 3; c++ ) groundPaint[v * 3 + c] = Scalar.Lerp(groundPaint[v * 3 + c], color.asArray()[c], amount);
    }
    groundDirty = true;
}
// Ondulations : spirales qui se propagent autour de chaque tourbillon tiré au sol
function waveGround():void {
    const { AMPLITUDE, RADIUS, WAVELENGTH, SPEED, SPIRAL } = GROUND_WAVES;
    for( let v = 0; v < groundCount; v++ ) {
        const x = groundRest[v * 3];
        const z = groundRest[v * 3 + 2];
        let height = groundRest[v * 3 + 1];
        for( const wave of waves ) {
            const dx = x - wave.x;
            const dz = z - wave.z;
            const distance = Math.hypot(dx, dz);
            if( distance > RADIUS * 2 ) continue;
            const spiral = Math.atan2(dz, dx) * SPIRAL;
            height += wave.strength * AMPLITUDE * Math.sin(distance / WAVELENGTH * Math.PI * 2 - time * SPEED + spiral)
                * Math.exp(-((distance / RADIUS) ** 2));
        }
        groundPositions[v * 3 + 1] = height;
    }
    ground.updateVerticesData(VertexBuffer.PositionKind, groundPositions);
    VertexData.ComputeNormals(groundPositions, groundIndices, groundNormals);
    ground.updateVerticesData(VertexBuffer.NormalKind, groundNormals);
}

/* COLLINES */
// Collines rondes au bord du village (couleur par instance)
const hillModel = MeshBuilder.CreateSphere("vangogh.hill", { diameter:1, segments:12 }, scene);
hillModel.material  = wallMaterial;
hillModel.isVisible = false;
hillModel.parent    = root;
hillModel.registerInstancedBuffer("color", 4);
hillModel.instancedBuffers.color = new Color4(1, 1, 1, 1);
for( let i = 0; i < HILL_COUNT; i++ ) {
    const angle = (i + random() * .5) / HILL_COUNT * Math.PI * 2;
    const size  = HILL_SIZE_MIN + random() * (HILL_SIZE_MAX - HILL_SIZE_MIN);
    const hill = hillModel.createInstance(`vangogh.hill.${i}`);
    hill.position.set(Math.sin(angle) * HILL_RING, 0, Math.cos(angle) * HILL_RING);
    hill.scaling.set(size, size * .45, size);
    hill.instancedBuffers.color = new Color4(1, 1, 1, 1);
    hill.checkCollisions = true;
    hill.parent          = root;
    const paintable = addPaintable(hill, [hill], HILL_ALIVE, (life) => setInstanceColor(hill, mixColor(DEAD.HILL, paintable, life)));
}
// Collines bleues au loin : silhouette ondulée en anneau, couleur plate qui suit l'atmosphère
const farHillsMaterial = createZoneMaterial("vangogh.farHillsMaterial", Color3.Black(), DEAD.FAR_HILLS.clone());
{
    const { DISTANCE, HEIGHT_MIN, HEIGHT_MAX } = FAR_HILLS;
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
    farHillsMaterial.disableLighting = true;
    farHillsMaterial.fogEnabled      = false;
    farHills.material   = farHillsMaterial;
    farHills.isPickable = false;
    farHills.parent     = root;
}

/* MAISONS */
// Corps d'une maison (murs + toit), sans fenêtres : modèle commun à toutes, en instances colorées une à une
function createHouseModel():Mesh {
    const walls = MeshBuilder.CreateBox("vangogh.house.walls", { width:HOUSE_WIDTH, height:HOUSE_HEIGHT, depth:HOUSE_DEPTH }, scene);
    walls.position.y = HOUSE_HEIGHT / 2;
    walls.material   = wallMaterial;
    const roof = createRoof("vangogh.house.roof", HOUSE_WIDTH * ROOF_OVERHANG, ROOF_HEIGHT, HOUSE_DEPTH * ROOF_OVERHANG, roofMaterial);
    roof.position.y = HOUSE_HEIGHT;
    const model = Mesh.MergeMeshes([walls, roof], true, true, undefined, false, true)!;
    model.name      = "vangogh.house";
    model.isVisible = false;
    model.parent    = root;
    model.registerInstancedBuffer("color", 4);
    model.instancedBuffers.color = new Color4(1, 1, 1, 1);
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
    house.instancedBuffers.color = new Color4(1, 1, 1, 1);
    house.checkCollisions = true;
    house.parent          = root;
    return house;
}
// Fenêtres d'une maison de la rue : deux carreaux sur la façade, un matériau propre (éteint au départ)
function createWindows(name:string, house:InstancedMesh):{ windows:Mesh, set:WindowSet } {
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
    return { windows, set:{ material, lit:false, glow:0, light:0 } };
}
// Une maison qui peut reprendre vie
function addHouse(house:InstancedMesh, meshes:AbstractMesh[], windows:WindowSet | null):Paintable {
    const paintable = addPaintable(house, meshes, WALL_COLOR, (life) => setInstanceColor(house, mixColor(DEAD.HOUSE, paintable, life)), windows);
    return paintable;
}
// Rangées de la rue : une maison à chaque emplacement, face à face deux à deux ; une lumière par paire
const streetLights:{ light:PointLight, windows:WindowSet[] }[] = [];
let streetIndex = 0;
for( let z = HOUSE_Z_MIN; z <= HOUSE_Z_MAX; z += HOUSE_SPACING ) {
    const pair:WindowSet[] = [];
    for( const rowX of STREET_ROWS ) {
        const name = `vangogh.streetHouse.${streetIndex++}`;
        const house = placeHouse(name, rowX, z);
        const { windows, set } = createWindows(`${name}.windows`, house);
        addHouse(house, [house, windows], set);
        pair.push(set);
    }
    // Lumière toujours active, d'intensité nulle tant que la paire est éteinte (pas de recompilation des shaders)
    const light = new PointLight(`vangogh.streetLight.${streetLights.length}`, new Vector3(0, STREET_LIGHT_Y, z), scene);
    light.diffuse   = STREET_LIGHT_COLOR;
    light.specular  = Color3.Black();
    light.intensity = 0;
    light.range     = STREET_LIGHT_RANGE;
    light.parent    = root;
    streetLights.push({ light, windows:pair });
}
// Rangées du fond : maisons aveugles, avec quelques trous
let backIndex = 0;
for( const rowX of BACK_ROWS ) {
    for( let z = HOUSE_Z_MIN; z <= HOUSE_Z_MAX; z += HOUSE_SPACING ) {
        if( random() < HOUSE_GAP_RATE ) continue;
        const house = placeHouse(`vangogh.backHouse.${backIndex++}`, rowX, z);
        addHouse(house, [house], null);
    }
}

/* ÉGLISE */
// Nef, tour carrée et clocher pointu, au bout de la rue, sous un même pivot (elle ondule d'un bloc)
const churchRoot = new TransformNode("vangogh.church", scene);
churchRoot.position.copyFrom(CHURCH_POSITION);
churchRoot.parent = root;
const nave = MeshBuilder.CreateBox("vangogh.church.nave", { width:CHURCH_SIZE.x, height:CHURCH_SIZE.y, depth:CHURCH_SIZE.z }, scene);
nave.position.y = CHURCH_SIZE.y / 2;
nave.material   = churchWallMaterial;
const naveRoof = createRoof("vangogh.church.roof", CHURCH_SIZE.x * ROOF_OVERHANG, ROOF_HEIGHT * 1.5, CHURCH_SIZE.z, churchRoofMaterial);
naveRoof.position.y = CHURCH_SIZE.y;
const tower = MeshBuilder.CreateBox("vangogh.church.tower", { width:TOWER_SIZE.x, height:TOWER_SIZE.y, depth:TOWER_SIZE.z }, scene);
tower.position.set(0, TOWER_SIZE.y / 2, -CHURCH_SIZE.z / 2);
tower.material = churchWallMaterial;
const spire = MeshBuilder.CreateCylinder("vangogh.church.spire", { diameterTop:0, diameterBottom:TOWER_SIZE.x * 1.3, height:SPIRE_HEIGHT, tessellation:4 }, scene);
spire.position.copyFrom(tower.position).addInPlaceFromFloats(0, (TOWER_SIZE.y + SPIRE_HEIGHT) / 2, 0);
spire.rotation.y = Math.PI / 4;
spire.material   = churchRoofMaterial;
// Porte au pied de la tour, qui s'allume comme une fenêtre
const door = MeshBuilder.CreatePlane("vangogh.church.door", { width:WINDOW_SIZE * 1.6, height:WINDOW_SIZE * 3 }, scene);
door.position.set(0, WINDOW_SIZE * 1.5, -CHURCH_SIZE.z / 2 - TOWER_SIZE.z / 2 - WINDOW_OFFSET);
door.material = doorMaterial;
const churchParts = [nave, naveRoof, tower, spire, door];
for( const part of churchParts ) {
    part.checkCollisions = part !== door;
    part.parent          = churchRoot;
    if( part !== door ) outline(part);
}
const church = addPaintable(churchRoot, churchParts, WALL_COLOR, (life) => {
    mixColor(DEAD.HOUSE, church, life);
    churchWallMaterial.diffuseColor.copyFrom(showColor);
    showColor.scaleToRef(DEAD.ROOF_SHADE, churchRoofMaterial.diffuseColor);
}, { material:doorMaterial, lit:false, glow:0, light:0 });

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
    // Torsion : chaque sommet tourne autour de l'axe selon sa hauteur ; nuances en gris (la couleur vient du matériau)
    const positions = flame.getVerticesData("position")!;
    const colors:number[] = [];
    for( let i = 0; i < positions.length; i += 3 ) {
        const angle = positions[i + 1] * CYPRESS_TWIST;
        const x = positions[i];
        const z = positions[i + 2];
        positions[i]     = x * Math.cos(angle) - z * Math.sin(angle);
        positions[i + 2] = x * Math.sin(angle) + z * Math.cos(angle);
        const shade = CYPRESS_SHADE_MIN + (CYPRESS_SHADE_MAX - CYPRESS_SHADE_MIN) * random() * random();
        colors.push(shade, shade, shade, 1);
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
const cypressMaterial = createZoneMaterial("vangogh.cypressMaterial", Color3.White());
cypress.material        = cypressMaterial;
cypress.checkCollisions = true;
cypress.parent          = root;
outline(cypress);
// Figé : couleur écrue plate (émissive) ; vivant : son vert sombre, ou la couleur peinte
const cypressPaintable = addPaintable(cypress, [cypress], CYPRESS_COLOR, (life) => {
    cypressPaintable.aliveColor.scaleToRef(life, cypressMaterial.diffuseColor);
    DEAD.CYPRESS.scaleToRef(1 - life, cypressMaterial.emissiveColor);
});

/* CIEL */
// Étoiles d'origine tirées au hasard devant le village
const stars = Array.from({ length:STAR_COUNT }, () => {
    const azimuth = (random() * 2 - 1) * STAR_AZIMUTH;
    return {
        direction: new Vector3(Math.sin(azimuth), STAR_HEIGHT_MIN + random() * (STAR_HEIGHT_MAX - STAR_HEIGHT_MIN), Math.cos(azimuth)),
        size     : STAR_SIZE_MIN + random() * (STAR_SIZE_MAX - STAR_SIZE_MIN),
    };
});
const sky = createSwirlSky("vangogh.sky", root, {
    diameter:SKY.DIAMETER, top:SKY.TOP, horizon:SKY.HORIZON, stroke:SKY.STROKE, light:SKY.LIGHT,
    starColor:SKY.STAR_COLOR, moonColor:SKY.MOON_COLOR, deadCanvas:DEAD.CANVAS, deadStroke:DEAD.STROKE,
    scale:SKY.SCALE, stripes:SKY.STRIPES, drift:SKY.DRIFT,
    vortices:VORTICES.map(({ DIRECTION, RADIUS, STRENGTH, SPIN }) => ({ direction:DIRECTION, radius:RADIUS, strength:STRENGTH, spin:SPIN })),
    stars,
    moon:{ direction:MOON_DIRECTION, size:MOON_SIZE },
    paint:{ max:SKY_PAINT.MAX, radius:SKY_PAINT.RADIUS, maxRadius:SKY_PAINT.MAX_RADIUS, spread:SKY_PAINT.SPREAD, tint:SKY_PAINT.TINT, merge:SKY_PAINT.MERGE },
    userVortex:{ max:SKY_VORTEX.MAX, radius:SKY_VORTEX.RADIUS, strength:SKY_VORTEX.STRENGTH, spin:SKY_VORTEX.SPIN, grow:SKY_VORTEX.GROW, life:SKY_VORTEX.LIFE },
    userStar:{ max:SKY_STAR.MAX, sizeMin:SKY_STAR.SIZE_MIN, sizeMax:SKY_STAR.SIZE_MAX, grow:SKY_STAR.GROW, life:SKY_STAR.LIFE },
});

/* ÉTOILES POSÉES */
// Petites étoiles lumineuses laissées par le mode Étoile sur le sol et les murs ; les plus anciennes s'effacent
const stickerMaterial = new StandardMaterial("vangogh.sticker.material", scene);
stickerMaterial.emissiveColor   = STICKERS.GLOW;
stickerMaterial.disableLighting = true;
const stickerModel = MeshBuilder.CreatePolyhedron("vangogh.sticker", { type:1, size:STICKERS.SIZE / 2 }, scene);
stickerModel.material   = stickerMaterial;
stickerModel.isVisible  = false;
stickerModel.isPickable = false;
stickerModel.parent     = root;
const stickers:{ mesh:InstancedMesh, phase:number }[] = [];
function addSticker(local:Vector3):void {
    const mesh = stickerModel.createInstance(`vangogh.sticker.${stickers.length}`);
    mesh.position.copyFrom(local).addInPlaceFromFloats(0, STICKERS.LIFT, 0);
    mesh.isPickable = false;
    mesh.parent     = root;
    stickers.push({ mesh, phase:Math.random() * Math.PI * 2 });
    if( stickers.length > STICKERS.MAX ) stickers.shift()!.mesh.dispose();
}

/* ÉCLAT JAUNE ET SORTIE */
// Au bout de deux minutes dans le tableau, l'éclat apparaît devant le cadre, et le cadre permet de sortir
createColorShard(vangoghZone, SHARD_POSITION, () => done);
const portal = vangoghZone.exit!;
portal.setEnabled(false);

/* TIRS */
// Un tir touche le décor du tableau : selon le mode, il ranime, fait onduler ou allume ce qu'il touche
export function paintHit(mesh:AbstractMesh, point:Vector3, shot:Shot):void {
    if( activeZone !== vangoghZone ) return;
    shotsLanded++;
    const local = point.subtract(root.position);
    // Le sol
    if( mesh === ground ) {
        if( shot.mode === "swirl" ) {
            waves.push({ x:local.x, z:local.z, strength:0 });
            if( waves.length > GROUND_WAVES.MAX ) waves.shift();
            paintGroundAt(local.x, local.z, GROUND_PAINT_RADIUS * .6, null, .6);
        }
        else if( shot.mode === "star" ) {
            addSticker(local);
            paintGroundAt(local.x, local.z, GROUND_PAINT_RADIUS * .4, null, .6);
        }
        else paintGroundAt(local.x, local.z, GROUND_PAINT_RADIUS, shot.color);
        return;
    }
    // Un élément du village
    const paintable = paintableByMesh.get(mesh);
    if( !paintable ) return;
    if( shot.mode === "swirl" ) {
        paintable.swayTarget = 1;
        paintable.lifeTarget = Math.max(paintable.lifeTarget, .6);
    }
    else if( shot.mode === "star" ) {
        addSticker(local);
        if( paintable.windows ) paintable.windows.lit = true;
        paintable.lifeTarget = Math.max(paintable.lifeTarget, .6);
    }
    else {
        paintable.aliveColor = shot.color.clone();
        paintable.lifeTarget = 1;
        if( paintable.windows ) paintable.windows.lit = true;
    }
}
// Un tir part dans le ciel : tourbillon, étoile ou tache de couleur dans sa direction
export function paintSky(direction:Vector3, shot:Shot):void {
    if( activeZone !== vangoghZone ) return;
    shotsLanded++;
    if( shot.mode === "swirl" ) sky.addVortex(direction);
    else if( shot.mode === "star" ) sky.addStar(direction, shot.color);
    else sky.addPaint(direction, shot.color);
}

/* MISE À JOUR */
// Vie de tout le tableau pendant l'intro : vivant, puis il se fige
function updateIntro(dt:number):void {
    const before = alive;
    introTime += dt;
    alive = 1 - Scalar.SmoothStep(0, 1, Scalar.Clamp((introTime - INTRO_HOLD) / INTRO_DRAIN, 0, 1));
    if( alive !== before ) groundDirty = true;
    sky.setAlive(alive);
}
// Atmosphère : de la toile figée vers la nuit, selon l'intro et les tirs reçus
function updateAtmosphere():void {
    const night = Math.max(alive, Math.min(shotsLanded / LIFE_SHOTS, 1));
    const { ATMOSPHERE } = ZONES.VANGOGH;
    const deadAtmosphere = DEAD.ATMOSPHERE;
    Color3.LerpToRef(deadAtmosphere.FOG_COLOR, ATMOSPHERE.FOG_COLOR, night, atmosphere.FOG_COLOR);
    Color3.LerpToRef(deadAtmosphere.AMBIENT_SKY, ATMOSPHERE.AMBIENT_SKY, night, atmosphere.AMBIENT_SKY);
    Color3.LerpToRef(deadAtmosphere.AMBIENT_GROUND, ATMOSPHERE.AMBIENT_GROUND, night, atmosphere.AMBIENT_GROUND);
    atmosphere.FOG_DENSITY       = Scalar.Lerp(deadAtmosphere.FOG_DENSITY, ATMOSPHERE.FOG_DENSITY, night);
    atmosphere.AMBIENT_INTENSITY = Scalar.Lerp(deadAtmosphere.AMBIENT_INTENSITY, ATMOSPHERE.AMBIENT_INTENSITY, night);
    Color3.LerpToRef(DEAD.FAR_HILLS, FAR_HILLS.COLOR, night, farHillsMaterial.emissiveColor);
}
// Éléments du village : vie, couleur, ondulation, fenêtres
function updatePaintables(dt:number):void {
    for( const paintable of paintables ) {
        paintable.life = Math.min(paintable.life + REVIVE_SPEED * dt, paintable.lifeTarget);
        paintable.sway = Math.min(paintable.sway + SWAY.GROW * dt, paintable.swayTarget);
        paintable.show(Math.max(alive, paintable.life), paintable.aliveColor);
        // Ondulation : il penche d'un côté puis de l'autre et respire, comme les lignes du peintre
        if( paintable.sway > 0 ) {
            const angle = time * SWAY.SPEED + paintable.phase;
            const { pivot, baseRotation, baseScaling, sway } = paintable;
            pivot.rotation.set(
                baseRotation.x + Math.cos(angle * .8) * SWAY.ANGLE * sway,
                baseRotation.y,
                baseRotation.z + Math.sin(angle) * SWAY.ANGLE * sway
            );
            pivot.scaling.set(baseScaling.x, baseScaling.y * (1 + Math.sin(angle * 2) * SWAY.BREATH * sway), baseScaling.z);
        }
        // Fenêtres : allumées pendant l'intro, puis par les tirs
        const windows = paintable.windows;
        if( windows ) {
            windows.glow = Math.min(windows.glow + (windows.lit ? dt / WINDOW_FADE : 0), 1);
            windows.light = Math.max(alive, windows.glow);
            Color3.LerpToRef(WINDOW_DARK, WINDOW_GLOW, windows.light, windows.material.emissiveColor);
        }
    }
    // Une lumière par paire de maisons de la rue, selon leurs fenêtres
    for( const { light, windows } of streetLights ) {
        light.intensity = (windows[0].light + windows[1].light) / 2 * STREET_LIGHT_INTENSITY;
    }
}
// Sol : ondulations, couleurs
function updateGround(dt:number):void {
    for( const wave of waves ) wave.strength = Math.min(wave.strength + GROUND_WAVES.GROW * dt, 1);
    if( waves.length > 0 ) waveGround();
    if( groundDirty ) paintGround();
}
// Étoiles posées qui scintillent
function updateStickers():void {
    for( const { mesh, phase } of stickers ) {
        mesh.scaling.setAll(.75 + .35 * Math.sin(time * STICKERS.TWINKLE + phase));
        mesh.rotation.y = time + phase;
    }
}
hooksRenderLoop.set('vangogh.update', (dt:number) => {
    if( activeZone !== vangoghZone ) return;
    time += dt;
    updateIntro(dt);
    sky.update(dt);
    updateAtmosphere();
    updatePaintables(dt);
    updateGround(dt);
    updateStickers();
    // Deux minutes passées : éclat et sortie
    paintedTime += dt;
    if( !done && paintedTime >= EXIT_TIME ) done = true;
    if( done ) doneTime += dt;
    portal.setEnabled(done || hasColor("vangogh"));
});

/* ENTRÉE / SORTIE */
// À chaque entrée : le tableau vivant, puis il se fige (les traces déjà peintes restent) ; modes de tir proposés
vangoghZone.onEnter.push(() => {
    introTime = 0;
    alive     = 1;
    groundDirty = true;
    // Test : on arrive ici sans être passé par Friedrich, le pistolet est donné
    if( DEBUG.GIVE_WEAPON && !isWeaponEquipped() ) {
        weaponRoot.setEnabled(true);
        equipWeapon();
    }
    setWeaponModes(WEAPON.MODES);
});
vangoghZone.onExit.push(() => setWeaponModes(null));

/* HUD */
// Titre pendant le tableau vivant, puis l'invitation à peindre, puis la sortie
hudMessages.set('vangogh.story', () => {
    if( activeZone !== vangoghZone ) return null;
    if( introTime < INTRO_HOLD ) return "La Nuit étoilée · Vincent van Gogh, 1889";
    if( introTime < INTRO_HOLD + INTRO_DRAIN ) return "… et le tableau se fige.";
    if( done && doneTime < HINT_TIME && !hasColor("vangogh") ) return "Le tableau respire. L'éclat jaune t'attend près du cadre : pars quand tu veux.";
    if( introTime < INTRO_HOLD + INTRO_DRAIN + HINT_TIME ) {
        return isWeaponEquipped()
            ? "Redonne-lui vie : tire où tu veux · [1] Tourbillon · [2] Étoile · [3] Couleur · molette"
            : "Redonne-lui vie…";
    }
    return null;
});
