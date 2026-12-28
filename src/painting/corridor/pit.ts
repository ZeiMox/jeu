import { Color3, MeshBuilder, PointLight, StandardMaterial, TransformNode } from "@babylonjs/core";
import { scene } from "../base.ts";
import { CORRIDOR, PIT } from "../config.ts";
import { getNicheWallX } from "./corridor.ts";

const {
    Z_MIN, Z_MAX, FLOOR_Y, WALL_THICKNESS, COLOR, EMISSIVE, LAVA_COLOR, LAVA_COUNT, LAVA_LENGTH, LAVA_WIDTH,
    LAVA_SEED, LIGHT_COLOR, LIGHT_INTENSITY, LIGHT_RANGE, LIGHT_POSITIONS
} = PIT;
const { FLOOR_THICKNESS, MAX_LIGHTS } = CORRIDOR;
const HALF_WIDTH = getNicheWallX(1);
const LENGTH     = Z_MAX - Z_MIN;
const CENTER_Z   = (Z_MIN + Z_MAX) / 2;
const TOP_Y      = -FLOOR_THICKNESS;
const HEIGHT     = TOP_Y - FLOOR_Y;
const CENTER_Y   = (TOP_Y + FLOOR_Y) / 2;

export const pitRoot = new TransformNode("pit.root", scene);

// création des matériaux
const rockMaterial = new StandardMaterial("pit.rockMaterial", scene);
rockMaterial.diffuseColor          = COLOR;
rockMaterial.emissiveColor         = EMISSIVE;
rockMaterial.specularColor         = Color3.Black();
rockMaterial.maxSimultaneousLights = MAX_LIGHTS;
const lavaMaterial = new StandardMaterial("pit.lavaMaterial", scene);
lavaMaterial.emissiveColor   = LAVA_COLOR;
lavaMaterial.diffuseColor    = Color3.Black();
lavaMaterial.disableLighting = true;
// on fait le sol et mur 
const ground = MeshBuilder.CreateBox("pit.floor", { width:HALF_WIDTH * 2, height:WALL_THICKNESS, depth:LENGTH }, scene);
ground.position.set(0, FLOOR_Y - WALL_THICKNESS / 2, CENTER_Z);
ground.material        = rockMaterial;
ground.parent          = pitRoot;
ground.checkCollisions = true;
const walls = [
    { name:"left",  x:-(HALF_WIDTH + WALL_THICKNESS / 2), z:CENTER_Z, width:WALL_THICKNESS, depth:LENGTH },
    { name:"right", x:HALF_WIDTH + WALL_THICKNESS / 2,    z:CENTER_Z, width:WALL_THICKNESS, depth:LENGTH },
    { name:"near",  x:0, z:Z_MIN - WALL_THICKNESS / 2, width:HALF_WIDTH * 2 + WALL_THICKNESS * 2, depth:WALL_THICKNESS },
    { name:"far",   x:0, z:Z_MAX + WALL_THICKNESS / 2, width:HALF_WIDTH * 2 + WALL_THICKNESS * 2, depth:WALL_THICKNESS },
];
for( const { name, x, z, width, depth } of walls ) {
    const wall = MeshBuilder.CreateBox(`pit.wall.${name}`, { width, height:HEIGHT, depth }, scene);
    wall.position.set(x, CENTER_Y, z);
    wall.material        = rockMaterial;
    wall.parent          = pitRoot;
    wall.checkCollisions = true;
}
// on crée les fissures de lave
let seed = LAVA_SEED;
function random():number {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
}
const lavaModel = MeshBuilder.CreateBox("pit.lavaModel", { width:LAVA_WIDTH, height:.02, depth:LAVA_LENGTH }, scene);
lavaModel.material   = lavaMaterial;
lavaModel.parent     = pitRoot;
lavaModel.isVisible  = false;
lavaModel.isPickable = false;
for( let i = 0; i < LAVA_COUNT; i++ ) {
    const crack = lavaModel.createInstance(`pit.lava.${i}`);
    crack.position.set((random() * 2 - 1) * (HALF_WIDTH - LAVA_LENGTH / 2), FLOOR_Y + .01, Z_MIN + LAVA_LENGTH + random() * (LENGTH - LAVA_LENGTH * 2));
    crack.rotation.y = random() * Math.PI;
    crack.scaling.z  = .5 + random();
    crack.parent     = pitRoot;
    crack.isPickable = false;
}
// on crée les lumières
LIGHT_POSITIONS.forEach((position, i) => {
    const light = new PointLight(`pit.light.${i}`, position.clone(), scene);
    light.diffuse   = LIGHT_COLOR;
    light.specular  = LIGHT_COLOR;
    light.intensity = LIGHT_INTENSITY;
    light.range     = LIGHT_RANGE;
    light.parent    = pitRoot;
});
