import { type Color3, type Mesh, MeshBuilder, StandardMaterial, TransformNode } from "@babylonjs/core";
import { scene } from "./base.ts";
import { CORRIDOR, DOOR } from "./config.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";
import { getNicheWallX } from "./corridor/corridor.ts";

/*
    Porte de la fin : un mur blanc ferme le couloir juste après le dernier arrêt du wagon.
    Au milieu, une grande porte à deux battants encadrée d'or ; la lumière du fond est derrière.
    openDoor() fait pivoter les battants vers la lumière.
 */

/* VARIABLES */
// Configurations
const {
    Z, WALL_HEIGHT, WALL_THICKNESS, WALL_MARGIN, WIDTH, HEIGHT, LEAF_THICKNESS, TRIM,
    WALL_COLOR, LEAF_COLOR, TRIM_COLOR, OPEN_ANGLE, OPEN_TIME
} = DOOR;
const { MAX_LIGHTS } = CORRIDOR;
// Le mur va d'un fond de niche à l'autre
const HALF_WIDTH = getNicheWallX(1) + WALL_MARGIN;
// États : attente avant ouverture, puis avancement de 0 (fermée) à 1 (ouverte)
let opening = false;
let waitTime = 0;
let progress = 0;

/* ROOT */
export const doorRoot = new TransformNode("door.root", scene);
doorRoot.position.z = Z;

/* MATÉRIAUX */
function createMaterial(name:string, color:Color3, shiny:boolean = false):StandardMaterial {
    const material = new StandardMaterial(`door.${name}`, scene);
    material.diffuseColor          = color;
    material.specularColor         = shiny ? color : color.scale(0);
    material.maxSimultaneousLights = MAX_LIGHTS;
    return material;
}
const wallMaterial = createMaterial("wallMaterial", WALL_COLOR);
const leafMaterial = createMaterial("leafMaterial", LEAF_COLOR);
const trimMaterial = createMaterial("trimMaterial", TRIM_COLOR, true);

/* OUTILS */
// Boîte solide rattachée à un parent, définie par ses bords en x et en y
function slab(name:string, xMin:number, xMax:number, yMin:number, yMax:number, depth:number, material:StandardMaterial, parent:TransformNode):Mesh {
    const mesh = MeshBuilder.CreateBox(`door.${name}`, { width:xMax - xMin, height:yMax - yMin, depth }, scene);
    mesh.position.set((xMin + xMax) / 2, (yMin + yMax) / 2, 0);
    mesh.material        = material;
    mesh.checkCollisions = true;
    mesh.parent          = parent;
    return mesh;
}

/* MUR */
// Gauche, droite et linteau autour de l'ouverture
const halfDoor = WIDTH / 2;
slab("wall.left",  -HALF_WIDTH, -halfDoor, 0, WALL_HEIGHT, WALL_THICKNESS, wallMaterial, doorRoot);
slab("wall.right", halfDoor, HALF_WIDTH,   0, WALL_HEIGHT, WALL_THICKNESS, wallMaterial, doorRoot);
slab("wall.top",   -halfDoor, halfDoor, HEIGHT, WALL_HEIGHT, WALL_THICKNESS, wallMaterial, doorRoot);
// Moulure dorée autour de l'ouverture, qui dépasse du mur
const trimDepth = WALL_THICKNESS + TRIM / 2;
slab("trim.left",  -halfDoor - TRIM, -halfDoor, 0, HEIGHT + TRIM, trimDepth, trimMaterial, doorRoot);
slab("trim.right", halfDoor, halfDoor + TRIM,   0, HEIGHT + TRIM, trimDepth, trimMaterial, doorRoot);
slab("trim.top",   -halfDoor - TRIM, halfDoor + TRIM, HEIGHT, HEIGHT + TRIM, trimDepth, trimMaterial, doorRoot);

/* BATTANTS */
// Chacun tourne autour de sa charnière, sur le bord de l'ouverture
const leaves = [-1, 1].map(side => {
    const hinge = new TransformNode(`door.hinge.${side}`, scene);
    hinge.parent     = doorRoot;
    hinge.position.x = side * halfDoor;
    const leaf = slab(`leaf.${side}`, 0, halfDoor, 0, HEIGHT, LEAF_THICKNESS, leafMaterial, hinge);
    leaf.position.x = -side * halfDoor / 2;
    // Bande dorée au milieu du battant
    const band = slab(`leaf.${side}.band`, 0, halfDoor * .8, 0, TRIM / 2, LEAF_THICKNESS + .04, trimMaterial, hinge);
    band.position.set(-side * halfDoor / 2, HEIGHT / 2, 0);
    band.checkCollisions = false;
    return { hinge, side };
});

/* MISE À JOUR */
// Ouverture douce des battants, vers la lumière (+Z)
hooksRenderLoop.set('door.open', (dt:number) => {
    if( !opening || progress >= 1 ) return;
    if( waitTime > 0 ) {
        waitTime -= dt;
        return;
    }
    progress = Math.min(progress + dt / OPEN_TIME, 1);
    const eased = progress * progress * (3 - 2 * progress);
    for( const { hinge, side } of leaves ) hinge.rotation.y = side * OPEN_ANGLE * eased;
});

/* CONTRÔLES */
// Ouvre la porte (après un délai éventuel)
export function openDoor(delay:number = 0):void {
    if( opening ) return;
    opening  = true;
    waitTime = delay;
}
// La porte est-elle (au moins en partie) ouverte ?
export function isDoorOpen():boolean {
    return progress > 0;
}
