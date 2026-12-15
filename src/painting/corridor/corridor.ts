import { MeshBuilder, StandardMaterial, TransformNode } from "@babylonjs/core";
import { scene } from "../base.ts";
import { CORRIDOR } from "../config.ts";

/*
    Couloir des limbes.
    Pour l'instant : un sol blanc et deux murs provisoires, solides pour le joueur.
    Les arcades, la voûte, les bancs, la brume et la lumière du fond arrivent à l'étape 3.
 */

/* VARIABLES */
// Configurations
const { FLOOR_WIDTH, FLOOR_LENGTH, FLOOR_COLOR, FLOOR_SPECULAR, WALL_HEIGHT, WALL_THICKNESS } = CORRIDOR;

/* ROOT */
export const corridorRoot = new TransformNode("corridor.root", scene);

/* MATÉRIAUX */
// Blanc limbes, légèrement brillant
const floorMaterial = new StandardMaterial("corridor.floorMaterial", scene);
floorMaterial.diffuseColor  = FLOOR_COLOR;
floorMaterial.specularColor = FLOOR_SPECULAR;

/* SOL */
// Sol provisoire, centré sur l'origine et orienté le long de l'axe Z
const floor = MeshBuilder.CreateGround("corridor.floor", { width:FLOOR_WIDTH, height:FLOOR_LENGTH }, scene);
floor.material       = floorMaterial;
floor.parent         = corridorRoot;
floor.checkCollisions = true;

/* MURS PROVISOIRES */
// Un mur de chaque côté du sol, sur toute sa longueur
for( const side of [-1, 1] ) {
    const wall = MeshBuilder.CreateBox(`corridor.wall.${side}`, {
        width : WALL_THICKNESS,
        height: WALL_HEIGHT,
        depth : FLOOR_LENGTH
    }, scene);
    wall.position.x      = side * (FLOOR_WIDTH + WALL_THICKNESS) / 2;
    wall.position.y      = WALL_HEIGHT / 2;
    wall.material        = floorMaterial;
    wall.parent          = corridorRoot;
    wall.checkCollisions = true;
}
