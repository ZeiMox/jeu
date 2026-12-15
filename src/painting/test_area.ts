import { MeshBuilder, StandardMaterial, TransformNode } from "@babylonjs/core";
import { scene } from "./base.ts";
import { DEBUG, TEST_AREA } from "./config.ts";

/*
    Zone de test du joueur : bloc bas (on saute dessus), bloc haut (trop haut), rampe, marches.
    Sert à vérifier le saut, les collisions et la caméra anti-mur.
    Désactivable avec DEBUG.TEST_AREA ; à retirer quand le couloir sera construit.
 */

/* VARIABLES */
// Configurations
const { COLOR, OBSTACLES } = TEST_AREA;

/* ROOT */
export const testAreaRoot = new TransformNode("testArea.root", scene);
testAreaRoot.setEnabled(DEBUG.TEST_AREA);

/* MATÉRIAU */
// Gris menthe, pour se distinguer du sol
const testMaterial = new StandardMaterial("testArea.material", scene);
testMaterial.diffuseColor = COLOR;

/* OBSTACLES */
// Une boîte solide par obstacle de la config
for( const { NAME, SIZE, POSITION, TILT } of OBSTACLES ) {
    const obstacle = MeshBuilder.CreateBox(`testArea.${NAME}`, { width:SIZE.x, height:SIZE.y, depth:SIZE.z }, scene);
    obstacle.position.copyFrom(POSITION);
    obstacle.rotation.x      = TILT;
    obstacle.material        = testMaterial;
    obstacle.parent          = testAreaRoot;
    obstacle.checkCollisions = true;
}
