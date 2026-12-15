import { Color3, type InstancedMesh, MeshBuilder, StandardMaterial, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { ZONES } from "../config.ts";
import { createZone } from "./zone.ts";

/*
    Zone vide de test : une île flottante dans une brume mauve, quelques rochers et le portail de sortie.
    Sert à tester l'entrée / la sortie des tableaux ; chaque tableau aura sa propre zone à l'étape 6.
 */

/* VARIABLES */
// Configurations
const {
    PLATFORM_RADIUS, PLATFORM_DEPTH, PLATFORM_COLOR,
    ROCK_COUNT, ROCK_SIZE_MIN, ROCK_SIZE_MAX, ROCK_RING_MIN, ROCK_RING_MAX, ROCK_COLOR, ROCK_SEED, ROCK_CLEARANCE, SPAWN, EXIT
} = ZONES.TEST;
// Générateur pseudo-aléatoire à graine : le décor est le même à chaque partie
let seed = ROCK_SEED;
function random():number {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
}

/* ZONE */
export const testZone = createZone(ZONES.TEST);

/* MATÉRIAUX */
// Couleurs plates, sans reflets
function createMaterial(name:string, color:Color3):StandardMaterial {
    const material = new StandardMaterial(`testZone.${name}`, scene);
    material.diffuseColor  = color;
    material.specularColor = Color3.Black();
    return material;
}

/* ÎLE */
// Disque épais, dessus au niveau du sol de la zone
const platform = MeshBuilder.CreateCylinder("testZone.platform", {
    diameter: PLATFORM_RADIUS * 2,
    height  : PLATFORM_DEPTH,
    tessellation: 48,
}, scene);
platform.position.y      = -PLATFORM_DEPTH / 2;
platform.material        = createMaterial("platformMaterial", PLATFORM_COLOR);
platform.checkCollisions = true;
platform.parent          = testZone.root;

/* ROCHERS */
// Sphères aplaties en instances, en couronne autour du centre
const rockModel = MeshBuilder.CreateSphere("testZone.rock", { diameter:1, segments:6 }, scene);
rockModel.material  = createMaterial("rockMaterial", ROCK_COLOR);
rockModel.isVisible = false;
rockModel.parent    = testZone.root;
for( let i = 0; i < ROCK_COUNT; i++ ) {
    const angle    = (i + random() * .5) / ROCK_COUNT * Math.PI * 2;
    const distance = ROCK_RING_MIN + random() * (ROCK_RING_MAX - ROCK_RING_MIN);
    const size     = ROCK_SIZE_MIN + random() * (ROCK_SIZE_MAX - ROCK_SIZE_MIN);
    const position = new Vector3(Math.sin(angle) * distance, size * .3, Math.cos(angle) * distance);
    // Pas de rocher sur le point d'arrivée ni devant le portail
    if( Vector3.Distance(position, SPAWN) < ROCK_CLEARANCE + size || Vector3.Distance(position, EXIT) < ROCK_CLEARANCE + size ) continue;
    const rock:InstancedMesh = rockModel.createInstance(`testZone.rock.${i}`);
    rock.position.copyFrom(position);
    rock.scaling.set(size, size * .7, size);
    rock.rotation.y      = random() * Math.PI;
    rock.checkCollisions = true;
    rock.parent          = testZone.root;
}
