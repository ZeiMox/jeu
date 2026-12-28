import { Color3, type Mesh, MeshBuilder, SpotLight, StandardMaterial, Texture, TransformNode, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { CORRIDOR, FRAMES } from "../config.ts";
import { getModuleCenterZ, getNicheWallX } from "./corridor.ts";

const {
    LIST, CENTER_Y, BORDER, DEPTH, CANVAS_OFFSET, BORDER_COLOR, CANVAS_GLOW,
    SPOT_OFFSET, SPOT_TARGET, SPOT_COLOR, SPOT_INTENSITY, SPOT_ANGLE, SPOT_EXPONENT, SPOT_RANGE
} = FRAMES;
const { MAX_LIGHTS } = CORRIDOR;
export const frameRoots    = new Map<string, TransformNode>();
export const frameCanvases = new Map<string, Mesh>();
export const frameImages   = new Map<string, string>();

// on crée les matériaux pour les bordures
const borderMaterial = new StandardMaterial("frames.borderMaterial", scene);
borderMaterial.diffuseColor          = BORDER_COLOR;
borderMaterial.specularColor         = BORDER_COLOR;
borderMaterial.maxSimultaneousLights = MAX_LIGHTS;
function createCanvasMaterial(name:string, image:string):StandardMaterial {
    frameImages.set(name, image);
    const material = new StandardMaterial(`frames.${name}.canvasMaterial`, scene);
    material.diffuseTexture        = new Texture(image, scene);
    material.emissiveTexture       = material.diffuseTexture;
    material.emissiveColor         = CANVAS_GLOW;
    material.specularColor         = Color3.Black();
    material.fogEnabled            = false;
    material.maxSimultaneousLights = MAX_LIGHTS;
    return material;
}
// on crée les cadres et spot lumineux
for( const { NAME, MODULE, SIDE, FLOOR_Y, WIDTH, HEIGHT, IMAGE } of LIST ) {
    const root = new TransformNode(`frames.${NAME}.root`, scene);
    root.position.set(getNicheWallX(SIDE), FLOOR_Y + CENTER_Y, getModuleCenterZ(MODULE));
    root.rotation.y = SIDE * Math.PI / 2;
    frameRoots.set(NAME, root);

    const canvas = MeshBuilder.CreatePlane(`frames.${NAME}.canvas`, { width:WIDTH, height:HEIGHT }, scene);
    canvas.position.z = -CANVAS_OFFSET;
    canvas.material   = createCanvasMaterial(NAME, IMAGE);
    canvas.parent     = root;
    frameCanvases.set(NAME, canvas);

    const borders = [
        { width:WIDTH + BORDER * 2, height:BORDER, x:0, y:(HEIGHT + BORDER) / 2 },
        { width:WIDTH + BORDER * 2, height:BORDER, x:0, y:-(HEIGHT + BORDER) / 2 },
        { width:BORDER, height:HEIGHT, x:-(WIDTH + BORDER) / 2, y:0 },
        { width:BORDER, height:HEIGHT, x:(WIDTH + BORDER) / 2,  y:0 },
    ];
    borders.forEach(({ width, height, x, y }, i) => {
        const border = MeshBuilder.CreateBox(`frames.${NAME}.border.${i}`, { width, height, depth:DEPTH }, scene);
        border.position.set(x, y, -DEPTH / 2);
        border.material = borderMaterial;
        border.parent   = root;
    });

    const spot = new SpotLight(`frames.${NAME}.spot`, SPOT_OFFSET.clone(), SPOT_TARGET.subtract(SPOT_OFFSET).normalize(), SPOT_ANGLE, SPOT_EXPONENT, scene);
    spot.parent    = root;
    spot.diffuse   = SPOT_COLOR;
    spot.specular  = SPOT_COLOR;
    spot.intensity = SPOT_INTENSITY;
    spot.range     = SPOT_RANGE;
}

// on récupère la pos du devant du tableau
export function getFrameFrontPosition(name:string, distance:number):Vector3 {
    const root  = frameRoots.get(name)!;
    const front = new Vector3(-Math.sin(root.rotation.y), 0, -Math.cos(root.rotation.y)).scale(distance);
    return new Vector3(root.position.x, root.position.y - CENTER_Y, root.position.z).addInPlace(front);
}
