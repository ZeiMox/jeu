import { type Material, PBRMaterial, StandardMaterial, TransformNode } from "@babylonjs/core";
import { scene } from "../base.ts";
import { WHALES } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { getPlayerPosition } from "../player.ts";
import { createModelCopy, loadModel, type ModelCopy } from "../models.ts";

/*
    Baleines célestes (GLB importé et animé) : elles nagent lentement sous la voûte, venues de la lumière.
    Elles suivent le joueur à distance : elles apparaissent dans la brume devant lui, passent au-dessus
    de sa tête et se dissolvent derrière lui. Près des bouts du couloir, elles grandissent ou rétrécissent
    au lieu de traverser les murs.
 */

/* VARIABLES */
// Configurations
const {
    MODEL, COUNT, SIZE, Y, Y_AMPLITUDE, Y_PERIOD, X_AMPLITUDE, X_WAVELENGTH, SPEED, RANGE,
    Z_MIN, Z_MAX, FADE_DISTANCE, ANIMATION_SPEED, MODEL_ROTATION, YAW_OFFSET, COLOR, GLOW
} = WHALES;
// Baleines chargées
const whales:ModelCopy[] = [];
// Temps écoulé
let time = 0;

/* ROOT */
export const whalesRoot = new TransformNode("whales.root", scene);

/* MATÉRIAUX */
// Les couleurs d'origine (violet, bleu) deviennent le blanc des limbes, avec une légère lueur
function paintWhite(material:Material):void {
    if( material instanceof PBRMaterial ) {
        material.albedoColor.copyFrom(COLOR);
        material.emissiveColor.copyFrom(GLOW);
        material.metallic  = 0;
        material.roughness = 1;
    } else if( material instanceof StandardMaterial ) {
        material.diffuseColor.copyFrom(COLOR);
        material.emissiveColor.copyFrom(GLOW);
    }
}

/* CHARGEMENT */
// Un seul chargement, COUNT copies animées décalées dans le temps
loadModel(MODEL).then(container => {
    for( const material of container.materials ) paintWhite(material);
    for( let i = 0; i < COUNT; i++ ) {
        const whale = createModelCopy(container, `whales.${i}`, SIZE, whalesRoot, MODEL_ROTATION);
        for( const animation of whale.animations ) {
            animation.start(true, ANIMATION_SPEED);
            animation.goToFrame(animation.to * i / COUNT);
        }
        whales.push(whale);
    }
});

/* OUTILS */
// Position (modulo) de la baleine n sur sa boucle autour du joueur, entre -RANGE/2 et +RANGE/2
function getOffset(index:number):number {
    const travel = (time * SPEED + index * RANGE / COUNT) % RANGE;
    return RANGE / 2 - travel;
}
// Courbe que suivent les baleines : x et y en fonction de z
function getCurve(z:number, index:number):{ x:number, y:number } {
    const phase = index * Math.PI;
    return {
        x: Math.sin(z / X_WAVELENGTH * Math.PI * 2 + phase) * X_AMPLITUDE,
        y: Y + Math.sin(time / Y_PERIOD * Math.PI * 2 + phase) * Y_AMPLITUDE,
    };
}

/* MISE À JOUR */
// Nage vers -Z en ondulant, le corps orienté dans le sens du mouvement
hooksRenderLoop.set('whales.swim', (dt:number) => {
    if( !whalesRoot.isEnabled() || whales.length === 0 ) return;
    time += dt;
    const playerZ = getPlayerPosition().z;
    whales.forEach((whale, index) => {
        const z = playerZ + getOffset(index);
        // Hors du couloir : invisible ; près des bouts : plus petite
        const fade = Math.min(z - Z_MIN, Z_MAX - z) / FADE_DISTANCE;
        whale.root.setEnabled(fade > 0);
        if( fade <= 0 ) return;
        whale.root.scaling.setAll(Math.min(fade, 1));
        // Position sur la courbe, et regard vers le point suivant (vers -Z)
        const here = getCurve(z, index);
        const next = getCurve(z - 1, index);
        whale.root.position.set(here.x, here.y, z);
        whale.root.rotation.y = Math.atan2(next.x - here.x, -1) + YAW_OFFSET;
    });
});
