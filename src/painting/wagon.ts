import { Color3, type InstancedMesh, Mesh, MeshBuilder, PointLight, Quaternion, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { CORRIDOR, RAILS, WAGON } from "./config.ts";

//réglages du wagon
const {
    BODY_WIDTH, BODY_LENGTH, BODY_BOTTOM, BODY_HEIGHT, THICKNESS, RIM_SIZE, STRAP_WIDTH, STRAP_Z,
    WHEEL_RADIUS, WHEEL_Z, WHEEL_RIM, WHEEL_SPOKES, WHEEL_HUB, AXLE_RADIUS,
    LANTERN_POST_HEIGHT, LANTERN_SIZE, LANTERN_GLOW, LANTERN_LIGHT_COLOR, LANTERN_INTENSITY, LANTERN_RANGE,
    WOOD_COLOR, METAL_COLOR, SEAT_Z, HITBOX_HEIGHT
} = WAGON;
const { GAUGE } = RAILS;
const { MAX_LIGHTS } = CORRIDOR;
const BODY_TOP = BODY_BOTTOM + BODY_HEIGHT;
//base du wagon, le déplacer, deplace tout
export const wagonRoot = new TransformNode("wagon.root", scene);
wagonRoot.rotationQuaternion = Quaternion.Identity();

//materiaux
export const woodMaterial = new StandardMaterial("wagon.woodMaterial", scene);
woodMaterial.diffuseColor          = WOOD_COLOR.clone();
woodMaterial.specularColor         = Color3.Black();
woodMaterial.maxSimultaneousLights = MAX_LIGHTS;
export const metalMaterial = new StandardMaterial("wagon.metalMaterial", scene);
metalMaterial.diffuseColor          = METAL_COLOR.clone();
metalMaterial.specularColor         = METAL_COLOR.scale(.6);
metalMaterial.maxSimultaneousLights = MAX_LIGHTS;
const glassMaterial = new StandardMaterial("wagon.glassMaterial", scene);
glassMaterial.emissiveColor   = LANTERN_GLOW;
glassMaterial.diffuseColor    = Color3.Black();
glassMaterial.disableLighting = true;

//crée un bloc
function box(name:string, width:number, height:number, depth:number, x:number, y:number, z:number):Mesh {
    const mesh = MeshBuilder.CreateBox(`wagon.${name}`, { width, height, depth }, scene);
    mesh.position.set(x, y, z);
    return mesh;
}
//on fusionne en une seule mesh
function merge(name:string, parts:Mesh[], material:StandardMaterial):Mesh {
    const mesh = Mesh.MergeMeshes(parts, true)!;
    mesh.name       = `wagon.${name}`;
    mesh.material   = material;
    mesh.parent     = wagonRoot;
    mesh.isPickable = false;
    return mesh;
}

//on fait la caisse 
const halfWidth  = BODY_WIDTH / 2;
const halfLength = BODY_LENGTH / 2;
const wallY      = BODY_BOTTOM + BODY_HEIGHT / 2;
merge("body", [
    box("floor", BODY_WIDTH, THICKNESS, BODY_LENGTH, 0, BODY_BOTTOM + THICKNESS / 2, 0),
    box("front", BODY_WIDTH, BODY_HEIGHT, THICKNESS, 0, wallY, halfLength - THICKNESS / 2),
    box("back", BODY_WIDTH, BODY_HEIGHT, THICKNESS, 0, wallY, -halfLength + THICKNESS / 2),
    box("left", THICKNESS, BODY_HEIGHT, BODY_LENGTH, -halfWidth + THICKNESS / 2, wallY, 0),
    box("right", THICKNESS, BODY_HEIGHT, BODY_LENGTH, halfWidth - THICKNESS / 2, wallY, 0),
], woodMaterial);

const rimY = BODY_TOP + RIM_SIZE / 2;
const axleLength = GAUGE + WHEEL_RIM * 2;
const metalParts = [
    box("rimFront", BODY_WIDTH + RIM_SIZE, RIM_SIZE, RIM_SIZE, 0, rimY, halfLength),
    box("rimBack", BODY_WIDTH + RIM_SIZE, RIM_SIZE, RIM_SIZE, 0, rimY, -halfLength),
    box("rimLeft", RIM_SIZE, RIM_SIZE, BODY_LENGTH + RIM_SIZE, -halfWidth, rimY, 0),
    box("rimRight", RIM_SIZE, RIM_SIZE, BODY_LENGTH + RIM_SIZE, halfWidth, rimY, 0),
    box("rimBottom", BODY_WIDTH + RIM_SIZE, RIM_SIZE, BODY_LENGTH + RIM_SIZE, 0, BODY_BOTTOM - RIM_SIZE / 2, 0),
];
for( const z of STRAP_Z ) {
    for( const side of [-1, 1] ) {
        metalParts.push(box(`strap.${z}.${side}`, THICKNESS / 2, BODY_HEIGHT, STRAP_WIDTH, side * (halfWidth + THICKNESS / 4), wallY, z));
    }
}
for( const z of [-WHEEL_Z, WHEEL_Z] ) {
    const axle = MeshBuilder.CreateCylinder(`wagon.axle.${z}`, { diameter:AXLE_RADIUS * 2, height:axleLength }, scene);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, WHEEL_RADIUS, z);
    metalParts.push(axle);
}
//la lantern et lumière du wagon
const lanternPost = MeshBuilder.CreateCylinder("wagon.lanternPost", { diameter:AXLE_RADIUS * 2, height:LANTERN_POST_HEIGHT }, scene);
lanternPost.position.set(0, BODY_TOP + LANTERN_POST_HEIGHT / 2, halfLength + RIM_SIZE);
metalParts.push(lanternPost);
const lanternY = BODY_TOP + LANTERN_POST_HEIGHT + LANTERN_SIZE / 2;
metalParts.push(box("lanternCap", LANTERN_SIZE * 1.3, LANTERN_SIZE / 4, LANTERN_SIZE * 1.3, 0, lanternY + LANTERN_SIZE * .6, halfLength + RIM_SIZE));
merge("metal", metalParts, metalMaterial);

const lanternGlass = box("lanternGlass", LANTERN_SIZE, LANTERN_SIZE, LANTERN_SIZE, 0, lanternY, halfLength + RIM_SIZE);
lanternGlass.material   = glassMaterial;
lanternGlass.parent     = wagonRoot;
lanternGlass.isPickable = false;
export const lanternLight = new PointLight("wagon.lanternLight", lanternGlass.position.clone(), scene);
lanternLight.parent    = wagonRoot;
lanternLight.diffuse   = LANTERN_LIGHT_COLOR;
lanternLight.specular  = LANTERN_LIGHT_COLOR;
lanternLight.intensity = LANTERN_INTENSITY;
lanternLight.range     = LANTERN_RANGE;

//on fait la roue
const rim = MeshBuilder.CreateTorus("wagon.wheelRim", { diameter:WHEEL_RADIUS * 2 - WHEEL_RIM, thickness:WHEEL_RIM, tessellation:24 }, scene);
rim.rotation.z = Math.PI / 2;
const hub = MeshBuilder.CreateCylinder("wagon.wheelHub", { diameter:WHEEL_HUB * 2, height:WHEEL_RIM * 1.5 }, scene);
hub.rotation.z = Math.PI / 2;
const spokes = Array.from({ length:WHEEL_SPOKES }, (_, i) => {
    const spoke = box(`wheelSpoke.${i}`, WHEEL_RIM / 2, WHEEL_RADIUS * 2 - WHEEL_RIM, WHEEL_RIM / 2, 0, 0, 0);
    spoke.rotation.x = Math.PI * i / WHEEL_SPOKES;
    return spoke;
});
//on place les roues
const wheelModel = Mesh.MergeMeshes([rim, hub, ...spokes], true)!;
wheelModel.name       = "wagon.wheelModel";
wheelModel.material   = metalMaterial;
wheelModel.parent     = wagonRoot;
wheelModel.isVisible  = false;
wheelModel.isPickable = false;
export const wagonWheels:InstancedMesh[] = [];
for( const z of [-WHEEL_Z, WHEEL_Z] ) {
    for( const side of [-1, 1] ) {
        const wheel = wheelModel.createInstance(`wagon.wheel.${z}.${side}`);
        wheel.position.set(side * GAUGE / 2, WHEEL_RADIUS, z);
        wheel.parent     = wagonRoot;
        wheel.isPickable = false;
        wagonWheels.push(wheel);
    }
}
//on place le joueur dans le wagon
export const wagonSeat = new TransformNode("wagon.seat", scene);
wagonSeat.parent   = wagonRoot;
wagonSeat.position = new Vector3(0, BODY_BOTTOM + THICKNESS, SEAT_Z);

//zone de collision du wagon
export const wagonHitbox = MeshBuilder.CreateBox("wagon.hitbox", {
    width : GAUGE + WHEEL_RIM * 2,
    height: HITBOX_HEIGHT,
    depth : BODY_LENGTH,
}, scene);
wagonHitbox.position.y      = HITBOX_HEIGHT / 2;
wagonHitbox.isVisible       = false;
wagonHitbox.parent          = wagonRoot;
wagonHitbox.checkCollisions = true;
