import { type Material, PBRMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { BUTTERFLIES, CORRIDOR } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { createModelCopy, loadModel, type ModelCopy } from "../models.ts";
import { createRandom } from "../paintings/zone.ts";

/*
    Papillons lumineux (GLB importé et animé) qui voltigent devant les colonnes, le long du couloir.
    Ils brillent à travers la brume, comme les tableaux.
    Chacun se balade autour de son point d'ancrage en suivant une courbe douce (figure de Lissajous)
    et se tourne dans le sens de son vol.
 */

/* VARIABLES */
// Configurations
const {
    MODEL, COUNT, SIZE, Z_FROM, Z_TO, X_INSIDE, Y_MIN, Y_MAX, RADIUS, WANDER_SPEED, ANIMATION_SPEED, MODEL_ROTATION, YAW_OFFSET, EMISSIVE, ALPHA_CUTOFF, SEED
} = BUTTERFLIES;
const { HALF_WIDTH } = CORRIDOR;
// Papillons chargés, avec leur point d'ancrage et leurs fréquences de balade
type Butterfly = ModelCopy & { anchor:Vector3, freq:Vector3, phase:number };
const butterflies:Butterfly[] = [];
// Temps écoulé
let time = 0;

/* ROOT */
export const butterfliesRoot = new TransformNode("butterflies.root", scene);

/* MATÉRIAUX */
// Les textures du modèle n'ont pas de transparence : le fond des ailes est noir.
// La luminosité de la texture sert de masque : ce qui est noir disparaît, ce qui brille reste.
function cutOutBlack(material:Material):void {
    if( !(material instanceof PBRMaterial) || !material.albedoTexture ) return;
    const mask = material.albedoTexture.clone();
    if( !mask ) return;
    mask.name           = "butterflies.opacity";
    mask.getAlphaFromRGB = true;
    material.opacityTexture            = mask;
    material.useAlphaFromAlbedoTexture = false;
    material.transparencyMode          = PBRMaterial.PBRMATERIAL_ALPHATEST;
    material.alphaCutOff               = ALPHA_CUTOFF;
    material.fogEnabled                = false; // Ils percent la brume
    material.emissiveIntensity         = EMISSIVE;
}

/* CHARGEMENT */
// Un seul chargement, COUNT copies réparties le long du couloir, côtés alternés
loadModel(MODEL).then(container => {
    for( const material of container.materials ) cutOutBlack(material);
    const random = createRandom(SEED);
    for( let i = 0; i < COUNT; i++ ) {
        const copy = createModelCopy(container, `butterflies.${i}`, SIZE, butterfliesRoot, MODEL_ROTATION);
        const side = i % 2 === 0 ? -1 : 1;
        const z = Z_FROM + (Z_TO - Z_FROM) * (i + random() * .8) / COUNT;
        const anchor = new Vector3(side * (HALF_WIDTH + X_INSIDE), Y_MIN + random() * (Y_MAX - Y_MIN), z);
        const freq = new Vector3(.7 + random() * .6, 1.1 + random() * .8, .5 + random() * .5);
        for( const animation of copy.animations ) {
            animation.start(true, ANIMATION_SPEED * (.85 + random() * .3));
            animation.goToFrame(animation.to * random());
        }
        butterflies.push({ ...copy, anchor, freq, phase:random() * Math.PI * 2 });
    }
});

/* OUTILS */
// Position d'un papillon sur sa balade à l'instant t
function getWanderPosition(butterfly:Butterfly, t:number, result:Vector3):Vector3 {
    const { anchor, freq, phase } = butterfly;
    const s = t * WANDER_SPEED;
    return result.set(
        anchor.x + Math.sin(s * freq.x + phase) * RADIUS * .6, // Moins large : il reste le long des colonnes
        anchor.y + Math.sin(s * freq.y + phase * 2) * RADIUS * .4,
        anchor.z + Math.cos(s * freq.z + phase) * RADIUS,
    );
}

/* MISE À JOUR */
// Balade et orientation dans le sens du vol
const ahead = new Vector3();
hooksRenderLoop.set('butterflies.flutter', (dt:number) => {
    if( !butterfliesRoot.isEnabled() ) return;
    time += dt;
    for( const butterfly of butterflies ) {
        getWanderPosition(butterfly, time, butterfly.root.position);
        getWanderPosition(butterfly, time + .1, ahead);
        butterfly.root.rotation.y = Math.atan2(ahead.x - butterfly.root.position.x, ahead.z - butterfly.root.position.z) + YAW_OFFSET;
    }
});
