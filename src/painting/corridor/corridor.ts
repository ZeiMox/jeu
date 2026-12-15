import { Color3, Mesh, MeshBuilder, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { CORRIDOR, FRAMES } from "../config.ts";

/*
    Couloir des limbes : une nef blanche qui semble infinie.
    Modules d'arcade répétés le long de +Z : colonnes, arcades ouvertes sur des niches lumineuses,
    corniche, voûte en berceau nervurée, sol légèrement brillant, bancs dans les niches.
    Les niches qui portent un tableau ont un mur blanc au lieu du panneau lumineux (voir frames.ts).
    Tous les décors répétés sont des instances.
 */

/* VARIABLES */
// Configurations
const {
    Z_START, MODULE_LENGTH, MODULE_COUNT, HALF_WIDTH, NICHE_DEPTH, MAX_LIGHTS, COLORS, COLUMN,
    ARCH_THICKNESS, RIB_THICKNESS, ARC_SEGMENTS, CORNICE_HEIGHT, CORNICE_WIDTH, VAULT_TESSELLATION,
    PANEL_THICKNESS, BENCH, BACK_LIMIT_Z, BARRIER_HEIGHT
} = CORRIDOR;
// Dimensions déduites
const LENGTH       = MODULE_COUNT * MODULE_LENGTH;                        // Longueur totale
const CENTER_Z     = Z_START + LENGTH / 2;                                // Milieu du couloir
const ARCH_RADIUS  = MODULE_LENGTH / 2;                                   // Rayon des arcades latérales
const CORNICE_Y    = COLUMN.HEIGHT + ARCH_RADIUS;                         // Bas de la corniche
const VAULT_Y      = CORNICE_Y + CORNICE_HEIGHT;                          // Naissance de la voûte
const PANEL_X      = HALF_WIDTH + NICHE_DEPTH + PANEL_THICKNESS / 2;     // Axe des panneaux du fond des niches
const OUTER_X      = HALF_WIDTH + NICHE_DEPTH + PANEL_THICKNESS;         // Bord extérieur du couloir
const SIDES        = [-1, 1];                                             // Gauche / droite
// Niches qui portent un tableau : « module:côté »
const framedNiches = new Set(FRAMES.LIST.map(frame => `${frame.MODULE}:${frame.SIDE}`));

/* ROOT */
export const corridorRoot = new TransformNode("corridor.root", scene);

/* OUTILS */
// Position Z du milieu d'un module
export function getModuleCenterZ(module:number):number {
    return Z_START + (module + .5) * MODULE_LENGTH;
}
// Position X de la face intérieure du fond d'une niche (là où on accroche un tableau)
export function getNicheWallX(side:number):number {
    return side * (PANEL_X - PANEL_THICKNESS / 2);
}
// Matériau « peinture » : couleur plate, peu de reflets
function createMaterial(name:string, color:Color3, emissive:Color3 = Color3.Black()):StandardMaterial {
    const material = new StandardMaterial(`corridor.${name}Material`, scene);
    material.diffuseColor           = color;
    material.specularColor          = COLORS.SPECULAR;
    material.emissiveColor          = emissive;
    material.maxSimultaneousLights  = MAX_LIGHTS;
    return material;
}
// Modèle invisible qui ne sert qu'à créer des instances
function prepareModel(model:Mesh, material:StandardMaterial):Mesh {
    model.material   = material;
    model.parent     = corridorRoot;
    model.isVisible  = false;
    model.isPickable = false;
    return model;
}
// Instance d'un modèle, placée dans le couloir
function placeInstance(model:Mesh, name:string, position:Vector3, solid:boolean):void {
    const instance = model.createInstance(`corridor.${name}`);
    instance.position.copyFrom(position);
    instance.parent          = corridorRoot;
    instance.checkCollisions = solid;
}
// Demi-cercle vertical de rayon donné, dans le plan YZ (axis = "z") ou XY (axis = "x"), centré sur l'origine
function semicircle(radius:number, axis:"x" | "z"):Vector3[] {
    const points:Vector3[] = [];
    for( let i = 0; i <= ARC_SEGMENTS; i++ ) {
        const angle = Math.PI * i / ARC_SEGMENTS;
        const along = -radius * Math.cos(angle);
        const up    = radius * Math.sin(angle);
        points.push(axis === "z" ? new Vector3(0, up, along) : new Vector3(along, up, 0));
    }
    return points;
}
// Section carrée pour extruder les arcs
function squareShape(size:number):Vector3[] {
    const half = size / 2;
    return [
        new Vector3(-half, -half, 0),
        new Vector3(half, -half, 0),
        new Vector3(half, half, 0),
        new Vector3(-half, half, 0),
        new Vector3(-half, -half, 0),
    ];
}

/* MATÉRIAUX */
const floorMaterial = createMaterial("floor", COLORS.FLOOR);
const stoneMaterial = createMaterial("stone", COLORS.STONE, COLORS.STONE_EMISSIVE);
const benchMaterial = createMaterial("bench", COLORS.BENCH, COLORS.STONE_EMISSIVE);
// Fond des niches : lumière pure, insensible à l'éclairage
const glowMaterial  = createMaterial("glow", Color3.Black(), COLORS.GLOW);
glowMaterial.disableLighting = true;
// Le berceau de la voûte est vu de l'intérieur
stoneMaterial.backFaceCulling = false;

/* SOL */
// Un seul grand sol qui couvre la nef et les niches
const floor = MeshBuilder.CreateGround("corridor.floor", { width:OUTER_X * 2, height:LENGTH }, scene);
floor.position.z      = CENTER_Z;
floor.material        = floorMaterial;
floor.parent          = corridorRoot;
floor.checkCollisions = true;

/* MODÈLES */
// Colonne : socle, fût, chapiteau, fusionnés en une seule mesh
const shaftHeight = COLUMN.HEIGHT - COLUMN.BASE_HEIGHT - COLUMN.CAPITAL_HEIGHT;
const columnBase  = MeshBuilder.CreateBox("corridor.columnBase", { width:COLUMN.BASE_SIZE, height:COLUMN.BASE_HEIGHT, depth:COLUMN.BASE_SIZE }, scene);
columnBase.position.y = COLUMN.BASE_HEIGHT / 2;
const columnShaft = MeshBuilder.CreateCylinder("corridor.columnShaft", { diameter:COLUMN.RADIUS * 2, height:shaftHeight, tessellation:COLUMN.TESSELLATION }, scene);
columnShaft.position.y = COLUMN.BASE_HEIGHT + shaftHeight / 2;
const columnCapital = MeshBuilder.CreateBox("corridor.columnCapital", { width:COLUMN.CAPITAL_SIZE, height:COLUMN.CAPITAL_HEIGHT, depth:COLUMN.CAPITAL_SIZE }, scene);
columnCapital.position.y = COLUMN.HEIGHT - COLUMN.CAPITAL_HEIGHT / 2;
const columnModel = prepareModel(Mesh.MergeMeshes([columnBase, columnShaft, columnCapital], true)!, stoneMaterial);
columnModel.name = "corridor.columnModel";
// Arcade latérale : demi-cercle dans le plan YZ, posé sur le haut des colonnes
const archModel = prepareModel(MeshBuilder.ExtrudeShape("corridor.archModel", {
    shape: squareShape(ARCH_THICKNESS),
    path : semicircle(ARCH_RADIUS, "z").map(point => point.addInPlaceFromFloats(0, COLUMN.HEIGHT, 0)),
    cap  : Mesh.CAP_ALL,
}, scene), stoneMaterial);
// Nervure de la voûte : demi-cercle dans le plan XY, juste sous la surface du berceau
const ribModel = prepareModel(MeshBuilder.ExtrudeShape("corridor.ribModel", {
    shape: squareShape(RIB_THICKNESS),
    path : semicircle(HALF_WIDTH - RIB_THICKNESS / 2, "x").map(point => point.addInPlaceFromFloats(0, VAULT_Y, 0)),
    cap  : Mesh.CAP_ALL,
}, scene), stoneMaterial);
// Fond de niche : panneau lumineux, ou mur blanc derrière un tableau
const panelOptions = { width:PANEL_THICKNESS, height:VAULT_Y, depth:MODULE_LENGTH };
const glowPanelModel = prepareModel(MeshBuilder.CreateBox("corridor.glowPanelModel", panelOptions, scene), glowMaterial);
const wallPanelModel = prepareModel(MeshBuilder.CreateBox("corridor.wallPanelModel", panelOptions, scene), stoneMaterial);
// Banc : assise et deux pieds, fusionnés
const legHeight = BENCH.SEAT_HEIGHT - BENCH.SEAT_THICKNESS;
const benchSeat = MeshBuilder.CreateBox("corridor.benchSeat", { width:BENCH.DEPTH, height:BENCH.SEAT_THICKNESS, depth:BENCH.LENGTH }, scene);
benchSeat.position.y = BENCH.SEAT_HEIGHT - BENCH.SEAT_THICKNESS / 2;
const benchLegs = [-1, 1].map(end => {
    const leg = MeshBuilder.CreateBox("corridor.benchLeg", { width:BENCH.DEPTH, height:legHeight, depth:BENCH.LEG_WIDTH }, scene);
    leg.position.set(0, legHeight / 2, end * (BENCH.LENGTH / 2 - BENCH.LEG_WIDTH));
    return leg;
});
const benchModel = prepareModel(Mesh.MergeMeshes([benchSeat, ...benchLegs], true)!, benchMaterial);
benchModel.name = "corridor.benchModel";

/* COLONNES ET NERVURES */
// À chaque limite de module : une colonne de chaque côté et une nervure de voûte
for( let i = 0; i <= MODULE_COUNT; i++ ) {
    const z = Z_START + i * MODULE_LENGTH;
    for( const side of SIDES ) {
        placeInstance(columnModel, `column.${i}.${side}`, new Vector3(side * HALF_WIDTH, 0, z), true);
    }
    placeInstance(ribModel, `rib.${i}`, new Vector3(0, 0, z), false);
}

/* ARCADES, NICHES ET BANCS */
// Dans chaque module, de chaque côté : une arcade, le fond de la niche, parfois un banc
for( let i = 0; i < MODULE_COUNT; i++ ) {
    const z = getModuleCenterZ(i);
    for( const side of SIDES ) {
        const framed = framedNiches.has(`${i}:${side}`);
        placeInstance(archModel, `arch.${i}.${side}`, new Vector3(side * HALF_WIDTH, 0, z), false);
        placeInstance(framed ? wallPanelModel : glowPanelModel, `panel.${i}.${side}`, new Vector3(side * PANEL_X, VAULT_Y / 2, z), true);
        // Un banc dans une niche sur BENCH.EVERY, jamais devant un tableau
        if( !framed && i % BENCH.EVERY === 0 ) {
            placeInstance(benchModel, `bench.${i}.${side}`, new Vector3(side * (HALF_WIDTH + NICHE_DEPTH / 2), 0, z), true);
        }
    }
}

/* CORNICHE ET PLAFOND DES NICHES */
// De chaque côté, une longue corniche au-dessus des arcades, prolongée jusqu'au fond des niches
for( const side of SIDES ) {
    const innerX = HALF_WIDTH - CORNICE_WIDTH / 2;
    const cornice = MeshBuilder.CreateBox(`corridor.cornice.${side}`, {
        width : OUTER_X - innerX,
        height: CORNICE_HEIGHT,
        depth : LENGTH,
    }, scene);
    cornice.position.set(side * (innerX + OUTER_X) / 2, CORNICE_Y + CORNICE_HEIGHT / 2, CENTER_Z);
    cornice.material = stoneMaterial;
    cornice.parent   = corridorRoot;
}

/* VOÛTE */
// Demi-cylindre couché le long de Z, ouvert vers le bas
const vault = MeshBuilder.CreateCylinder("corridor.vault", {
    diameter    : HALF_WIDTH * 2,
    height      : LENGTH,
    arc         : .5,
    tessellation: VAULT_TESSELLATION,
    enclose     : false,
}, scene);
vault.rotation.x = Math.PI / 2;
vault.position.set(0, VAULT_Y, CENTER_Z);
vault.material   = stoneMaterial;
vault.parent     = corridorRoot;
vault.isPickable = false;

/* BARRIÈRE ARRIÈRE */
// Mur invisible derrière le point de réveil : le couloir continue dans la brume mais on n'y va pas
const backBarrier = MeshBuilder.CreateBox("corridor.backBarrier", {
    width : OUTER_X * 2,
    height: BARRIER_HEIGHT,
    depth : PANEL_THICKNESS,
}, scene);
backBarrier.position.set(0, BARRIER_HEIGHT / 2, BACK_LIMIT_Z);
backBarrier.isVisible       = false;
backBarrier.parent          = corridorRoot;
backBarrier.checkCollisions = true;
