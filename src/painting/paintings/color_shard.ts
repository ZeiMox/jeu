import { type Color3, MeshBuilder, PointLight, StandardMaterial, type Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { COLORS, SHARD } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { collectColor, hasColor } from "../game/color_progress.ts";
import { getNearDistance, interactions } from "../game/interactions.ts";
import { activeZone, type Zone } from "./zone.ts";

/*
    Éclat de couleur : chaque tableau en cache un. C'est un octaèdre lumineux de la couleur du tableau,
    qui flotte et tourne, avec une petite lumière. E pour le ramasser : la couleur est récupérée.
 */

/* VARIABLES */
// Configurations
const { SIZE, BOB, BOB_SPEED, SPIN_SPEED, GLOW, LIGHT_INTENSITY, LIGHT_RANGE, DISTANCE, HEIGHT_DIFF, PRIORITY } = SHARD;
// Temps écoulé (flottement)
let time = 0;

/* GÉNÉRATION */
// Éclat de la couleur d'un tableau, posé dans sa zone (position locale à la zone).
// isAvailable : tant qu'elle renvoie faux, l'éclat reste caché (ex. fenêtres de Van Gogh à rallumer)
export function createColorShard(zone:Zone, position:Vector3, isAvailable:() => boolean = () => true):void {
    const name  = zone.name;
    const color:Color3 = COLORS.LIST.find(entry => entry.NAME === name)!.PAINT;

    // Octaèdre lumineux
    const shard = MeshBuilder.CreatePolyhedron(`shard.${name}`, { type:1, size:SIZE }, scene);
    const material = new StandardMaterial(`shard.${name}.material`, scene);
    material.emissiveColor   = color.scale(GLOW);
    material.disableLighting = true;
    shard.material   = material;
    shard.position.copyFrom(position);
    shard.parent     = zone.root;
    shard.isPickable = false;

    // Petite lumière de sa couleur
    const light = new PointLight(`shard.${name}.light`, position.clone(), scene);
    light.diffuse   = color;
    light.specular  = color;
    light.intensity = LIGHT_INTENSITY;
    light.range     = LIGHT_RANGE;
    light.parent    = zone.root;

    // Déjà ramassé (on revient dans le tableau) : rien à voir
    const hide = () => {
        shard.setEnabled(false);
        light.setEnabled(false);
    };
    if( hasColor(name) ) hide();

    // Flottement et rotation, seulement quand la zone est active.
    // Caché : invisible et lumière à zéro (on évite d'activer une lumière, qui recompilerait les shaders)
    hooksRenderLoop.set(`shard.${name}.float`, () => {
        if( activeZone !== zone || !shard.isEnabled() ) return;
        const available = isAvailable();
        shard.isVisible = available;
        light.intensity = available ? LIGHT_INTENSITY : 0;
        shard.rotation.y = time * SPIN_SPEED;
        shard.position.y = position.y + Math.sin(time * BOB_SPEED) * BOB;
    });

    // Ramasser
    interactions.set(`shard.${name}.pickup`, {
        label      : "Ramasser la couleur",
        priority   : PRIORITY,
        getDistance: () => activeZone === zone && shard.isEnabled() && isAvailable()
            ? getNearDistance(shard.getAbsolutePosition(), DISTANCE, HEIGHT_DIFF)
            : null,
        action     : () => {
            collectColor(name);
            hide();
        },
    });
}

/* MISE À JOUR */
hooksRenderLoop.set('shard.time', (dt:number) => {
    time += dt;
});
