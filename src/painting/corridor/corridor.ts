import { Color3, Mesh, MeshBuilder, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { CORRIDOR, FRAMES } from "../config.ts";

// config
const {
    Z_START, MODULE_LENGTH, MODULE_COUNT, HALF_WIDTH, NICHE_DEPTH, MAX_LIGHTS, COLORS, COLUMN,
    ARCH_THICKNESS, RIB_THICKNESS, ARC_SEGMENTS, CORNICE_HEIGHT, CORNICE_WIDTH, VAULT_TESSELLATION,
    PANEL_THICKNESS, BENCH, BACK_LIMIT_Z, BARRIER_HEIGHT, FLOOR_THICKNESS, HOLES, RAILING_HEIGHT, RAILING_THICKNESS
} = CORRIDOR;

const LENGTH       = MODULE_COUNT * MODULE_LENGTH;                        
const CENTER_Z     = Z_START + LENGTH / 2;                                
const ARCH_RADIUS  = MODULE_LENGTH / 2;                                   
const CORNICE_Y    = COLUMN.HEIGHT + ARCH_RADIUS;                         
const VAULT_Y      = CORNICE_Y + CORNICE_HEIGHT;                          
const PANEL_X      = HALF_WIDTH + NICHE_DEPTH + PANEL_THICKNESS / 2;     
const OUTER_X      = HALF_WIDTH + NICHE_DEPTH + PANEL_THICKNESS;         
const SIDES        = [-1, 1];        
                                     
const framedNiches = new Set(FRAMES.LIST.filter(frame => frame.FLOOR_Y === 0).map(frame => `${frame.MODULE}:${frame.SIDE}`));


export const corridorRoot = new TransformNode("corridor.root", scene);
// fonctions utilitaires

export function getModuleCenterZ(module:number):number {
    return Z_START + (module + .5) * MODULE_LENGTH;
}
export function getNicheWallX(side:number):number {
    return side * (PANEL_X - PANEL_THICKNESS / 2);
}
export function isOverHole(x:number, z:number):boolean {
    return HOLES.some(hole => x >= hole.X_MIN && x <= hole.X_MAX && z >= hole.Z_MIN && z <= hole.Z_MAX);
}

function createMaterial(name:string, color:Color3, emissive:Color3 = Color3.Black()):StandardMaterial {
    const material = new StandardMaterial(`corridor.${name}Material`, scene);
    material.diffuseColor           = color;
    material.specularColor          = COLORS.SPECULAR;
    material.emissiveColor          = emissive;
    material.maxSimultaneousLights  = MAX_LIGHTS;
    return material;
}

// on prépare les modeles pour les réutiliser
function prepareModel(model:Mesh, material:StandardMaterial):Mesh {
    model.material   = material;
    model.parent     = corridorRoot;
    model.isVisible  = false;
    model.isPickable = false;
    return model;
}

// on place une instance d'un modèle
function placeInstance(model:Mesh, name:string, position:Vector3, solid:boolean):void {
    const instance = model.createInstance(`corridor.${name}`);
    instance.position.copyFrom(position);
    instance.parent          = corridorRoot;
    instance.checkCollisions = solid;
}

// fonctioons pour créer des formes de base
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

// on crée les matériaux
const floorMaterial = createMaterial("floor", COLORS.FLOOR);
const stoneMaterial = createMaterial("stone", COLORS.STONE, COLORS.STONE_EMISSIVE);
const benchMaterial = createMaterial("bench", COLORS.BENCH, COLORS.STONE_EMISSIVE);
const glowMaterial  = createMaterial("glow", Color3.Black(), COLORS.GLOW);
glowMaterial.disableLighting = true;
stoneMaterial.backFaceCulling = false;

// on crée les pièces entre les trous 
function createFloorPiece(name:string, xMin:number, xMax:number, zMin:number, zMax:number):void {
    const piece = MeshBuilder.CreateBox(`corridor.floor.${name}`, { width:xMax - xMin, height:FLOOR_THICKNESS, depth:zMax - zMin }, scene);
    piece.position.set((xMin + xMax) / 2, -FLOOR_THICKNESS / 2, (zMin + zMax) / 2);
    piece.material        = floorMaterial;
    piece.parent          = corridorRoot;
    piece.checkCollisions = true;
}
const sortedHoles = [...HOLES].sort((a, b) => a.Z_MIN - b.Z_MIN);
let floorCursorZ  = Z_START;
for( const hole of sortedHoles ) {
    createFloorPiece(`before.${hole.NAME}`, -OUTER_X, OUTER_X, floorCursorZ, hole.Z_MIN);
    createFloorPiece(`${hole.NAME}.left`, -OUTER_X, hole.X_MIN, hole.Z_MIN, hole.Z_MAX);
    createFloorPiece(`${hole.NAME}.right`, hole.X_MAX, OUTER_X, hole.Z_MIN, hole.Z_MAX);
    floorCursorZ = hole.Z_MAX;
}
createFloorPiece("end", -OUTER_X, OUTER_X, floorCursorZ, Z_START + LENGTH);

// on crée les barrières et rambardes
for( const hole of HOLES ) {
    const width = hole.X_MAX - hole.X_MIN;
    const depth = hole.Z_MAX - hole.Z_MIN;
    const half  = RAILING_THICKNESS / 2;
    const edges = [
        { name:"near",  open:hole.OPEN_EDGE === "near", x:(hole.X_MIN + hole.X_MAX) / 2, z:hole.Z_MIN - half, width:width + RAILING_THICKNESS * 2, depth:RAILING_THICKNESS },
        { name:"far",   open:hole.OPEN_EDGE === "far",  x:(hole.X_MIN + hole.X_MAX) / 2, z:hole.Z_MAX + half, width:width + RAILING_THICKNESS * 2, depth:RAILING_THICKNESS },
        { name:"left",  open:false, x:hole.X_MIN - half, z:(hole.Z_MIN + hole.Z_MAX) / 2, width:RAILING_THICKNESS, depth },
        { name:"right", open:false, x:hole.X_MAX + half, z:(hole.Z_MIN + hole.Z_MAX) / 2, width:RAILING_THICKNESS, depth },
    ];
    for( const edge of edges ) {
        const barrier = MeshBuilder.CreateBox(`corridor.holeBarrier.${hole.NAME}.${edge.name}`, { width:edge.width, height:BARRIER_HEIGHT, depth:edge.depth }, scene);
        barrier.position.set(edge.x, BARRIER_HEIGHT / 2, edge.z);
        barrier.isVisible       = false;
        barrier.parent          = corridorRoot;
        barrier.checkCollisions = true;
        if( edge.open ) continue;
        const railing = MeshBuilder.CreateBox(`corridor.holeRailing.${hole.NAME}.${edge.name}`, { width:edge.width, height:RAILING_HEIGHT, depth:edge.depth }, scene);
        railing.position.set(edge.x, RAILING_HEIGHT / 2, edge.z);
        railing.material = stoneMaterial;
        railing.parent   = corridorRoot;
    }
}

// on crée tous les modèles de base
const shaftHeight = COLUMN.HEIGHT - COLUMN.BASE_HEIGHT - COLUMN.CAPITAL_HEIGHT;
const columnBase  = MeshBuilder.CreateBox("corridor.columnBase", { width:COLUMN.BASE_SIZE, height:COLUMN.BASE_HEIGHT, depth:COLUMN.BASE_SIZE }, scene);
columnBase.position.y = COLUMN.BASE_HEIGHT / 2;
const columnShaft = MeshBuilder.CreateCylinder("corridor.columnShaft", { diameter:COLUMN.RADIUS * 2, height:shaftHeight, tessellation:COLUMN.TESSELLATION }, scene);
columnShaft.position.y = COLUMN.BASE_HEIGHT + shaftHeight / 2;
const columnCapital = MeshBuilder.CreateBox("corridor.columnCapital", { width:COLUMN.CAPITAL_SIZE, height:COLUMN.CAPITAL_HEIGHT, depth:COLUMN.CAPITAL_SIZE }, scene);
columnCapital.position.y = COLUMN.HEIGHT - COLUMN.CAPITAL_HEIGHT / 2;
const columnModel = prepareModel(Mesh.MergeMeshes([columnBase, columnShaft, columnCapital], true)!, stoneMaterial);
columnModel.name = "corridor.columnModel";

const archModel = prepareModel(MeshBuilder.ExtrudeShape("corridor.archModel", {
    shape: squareShape(ARCH_THICKNESS),
    path : semicircle(ARCH_RADIUS, "z").map(point => point.addInPlaceFromFloats(0, COLUMN.HEIGHT, 0)),
    cap  : Mesh.CAP_ALL,
}, scene), stoneMaterial);

const ribModel = prepareModel(MeshBuilder.ExtrudeShape("corridor.ribModel", {
    shape: squareShape(RIB_THICKNESS),
    path : semicircle(HALF_WIDTH - RIB_THICKNESS / 2, "x").map(point => point.addInPlaceFromFloats(0, VAULT_Y, 0)),
    cap  : Mesh.CAP_ALL,
}, scene), stoneMaterial);

// on crée les panneaux, bancs 
const panelOptions = { width:PANEL_THICKNESS, height:VAULT_Y, depth:MODULE_LENGTH };
const glowPanelModel = prepareModel(MeshBuilder.CreateBox("corridor.glowPanelModel", panelOptions, scene), glowMaterial);
const wallPanelModel = prepareModel(MeshBuilder.CreateBox("corridor.wallPanelModel", panelOptions, scene), stoneMaterial);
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

// on place les colonnes et les arcs du corridor
for( let i = 0; i <= MODULE_COUNT; i++ ) {
    const z = Z_START + i * MODULE_LENGTH;
    for( const side of SIDES ) {
        placeInstance(columnModel, `column.${i}.${side}`, new Vector3(side * HALF_WIDTH, 0, z), true);
    }
    placeInstance(ribModel, `rib.${i}`, new Vector3(0, 0, z), false);
}

for( let i = 0; i < MODULE_COUNT; i++ ) {
    const z = getModuleCenterZ(i);
    for( const side of SIDES ) {
        const framed = framedNiches.has(`${i}:${side}`);
        placeInstance(archModel, `arch.${i}.${side}`, new Vector3(side * HALF_WIDTH, 0, z), false);
        placeInstance(framed ? wallPanelModel : glowPanelModel, `panel.${i}.${side}`, new Vector3(side * PANEL_X, VAULT_Y / 2, z), true);
        // on place les bancs seulement dans les niches non encadrées
        if( !framed && i % BENCH.EVERY === 0 ) { 
            placeInstance(benchModel, `bench.${i}.${side}`, new Vector3(side * (HALF_WIDTH + NICHE_DEPTH / 2), 0, z), true);
        }
    }
}

// on place corniche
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

// on crée le plafond et le place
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

// on créer la barrière pour empecher de sortir
const backBarrier = MeshBuilder.CreateBox("corridor.backBarrier", {
    width : OUTER_X * 2,
    height: BARRIER_HEIGHT,
    depth : PANEL_THICKNESS,
}, scene);
backBarrier.position.set(0, BARRIER_HEIGHT / 2, BACK_LIMIT_Z);
backBarrier.isVisible       = false; // elle est invisible 
backBarrier.parent          = corridorRoot;
backBarrier.checkCollisions = true;
