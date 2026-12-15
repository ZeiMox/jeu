import { MeshBuilder, StandardMaterial, TransformNode } from "@babylonjs/core";
import { scene } from "../base.ts";
import { CORRIDOR } from "../config.ts";

/*
    Couloir des limbes.
    Pour l'instant : un simple sol blanc pour pouvoir marcher.
    Les arcades, la voûte, les bancs, la brume et la lumière du fond arrivent à l'étape 3.
 */

/* VARIABLES */
// Configurations
const { FLOOR_WIDTH, FLOOR_LENGTH, FLOOR_COLOR, FLOOR_SPECULAR } = CORRIDOR;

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
floor.material = floorMaterial;
floor.parent   = corridorRoot;
