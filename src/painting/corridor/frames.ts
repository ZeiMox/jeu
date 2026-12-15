import { Color3, DynamicTexture, type Mesh, MeshBuilder, SpotLight, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { CORRIDOR, FRAMES } from "../config.ts";
import { getModuleCenterZ, getNicheWallX } from "./corridor.ts";

/*
    Cadres des tableaux, accrochés au fond des niches du couloir, avec un spot au-dessus de chacun.
    Ce sont les points d'entrée dans les tableaux (game/painting_enter.ts).
    En attendant les vraies images, chaque toile affiche un dégradé aux couleurs du tableau.
 */

/* VARIABLES */
// Configurations
const {
    LIST, CENTER_Y, BORDER, DEPTH, CANVAS_OFFSET, BORDER_COLOR, TEXTURE_SIZE,
    SPOT_OFFSET, SPOT_TARGET, SPOT_COLOR, SPOT_INTENSITY, SPOT_ANGLE, SPOT_EXPONENT, SPOT_RANGE
} = FRAMES;
const { MAX_LIGHTS } = CORRIDOR;
// Toiles et roots, par nom de tableau
export const frameRoots    = new Map<string, TransformNode>();
export const frameCanvases = new Map<string, Mesh>();
// Image de chaque tableau (URL), affichée en plein écran quand on y entre
export const frameImages   = new Map<string, string>();

/* MATÉRIAUX */
// Moulure dorée commune à tous les cadres
const borderMaterial = new StandardMaterial("frames.borderMaterial", scene);
borderMaterial.diffuseColor          = BORDER_COLOR;
borderMaterial.specularColor         = BORDER_COLOR;
borderMaterial.maxSimultaneousLights = MAX_LIGHTS;
// Toile provisoire : dégradé vertical des couleurs du tableau, dessiné dans un canvas
// (le même canvas donne la texture et l'image plein écran)
function createCanvasMaterial(name:string, colors:string[]):StandardMaterial {
    const canvas  = document.createElement("canvas");
    canvas.width  = TEXTURE_SIZE;
    canvas.height = TEXTURE_SIZE;
    const ctx      = canvas.getContext("2d")!;
    const gradient = ctx.createLinearGradient(0, 0, 0, TEXTURE_SIZE);
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
    frameImages.set(name, canvas.toDataURL());
    const texture = new DynamicTexture(`frames.${name}.texture`, canvas, scene);
    texture.update();

    const material = new StandardMaterial(`frames.${name}.canvasMaterial`, scene);
    material.diffuseTexture        = texture;
    material.specularColor         = Color3.Black(); // Peinture mate
    material.maxSimultaneousLights = MAX_LIGHTS;
    return material;
}

/* GÉNÉRATION DES CADRES */
for( const { NAME, MODULE, SIDE, FLOOR_Y, WIDTH, HEIGHT, PLACEHOLDER } of LIST ) {
    // Root collé au fond de la niche (ou au mur du puits) ; son -Z local regarde vers la nef
    const root = new TransformNode(`frames.${NAME}.root`, scene);
    root.position.set(getNicheWallX(SIDE), FLOOR_Y + CENTER_Y, getModuleCenterZ(MODULE));
    root.rotation.y = SIDE * Math.PI / 2;
    frameRoots.set(NAME, root);

    // Toile
    const canvas = MeshBuilder.CreatePlane(`frames.${NAME}.canvas`, { width:WIDTH, height:HEIGHT }, scene);
    canvas.position.z = -CANVAS_OFFSET;
    canvas.material   = createCanvasMaterial(NAME, PLACEHOLDER);
    canvas.parent     = root;
    frameCanvases.set(NAME, canvas);

    // Moulure : haut, bas, gauche, droite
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

    // Spot au-dessus du tableau, orienté vers la toile (position et direction dans le repère du cadre)
    const spot = new SpotLight(`frames.${NAME}.spot`, SPOT_OFFSET.clone(), SPOT_TARGET.subtract(SPOT_OFFSET).normalize(), SPOT_ANGLE, SPOT_EXPONENT, scene);
    spot.parent    = root;
    spot.diffuse   = SPOT_COLOR;
    spot.specular  = SPOT_COLOR;
    spot.intensity = SPOT_INTENSITY;
    spot.range     = SPOT_RANGE;
}

/* CONTRÔLES */
// Point devant un cadre, à une distance donnée, au niveau du sol (pour les arrêts du wagon, l'entrée…)
export function getFrameFrontPosition(name:string, distance:number):Vector3 {
    const root  = frameRoots.get(name)!;
    const front = new Vector3(-Math.sin(root.rotation.y), 0, -Math.cos(root.rotation.y)).scale(distance);
    return new Vector3(root.position.x, root.position.y - CENTER_Y, root.position.z).addInPlace(front);
}
