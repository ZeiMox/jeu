import { Effect, PostProcess, Texture, Vector2 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { PAINT_FILTER } from "./config.ts";
import { playerCamera } from "./player.ts";

/*
    Filtre « peinture » appliqué à toute l'image, après le pipeline (tone mapping, bloom) :
    - filtre de Kuwahara : autour de chaque pixel, on regarde quatre carrés (haut-gauche, haut-droite…) et on
      garde la couleur moyenne du carré le plus uniforme. Les dégradés deviennent des aplats, les bords restent
      nets : l'image se découpe en touches de pinceau plates, comme une peinture numérique ;
    - les touches sont un peu tordues par un bruit, pour qu'elles ne soient pas alignées sur les pixels ;
    - un grain et une trame de toile par-dessus.
    Taille des touches réglée pour un écran de REFERENCE_HEIGHT pixels de haut, proportionnelle au-delà.
    Seulement dans les tableaux : game/paint_style.ts l'attache et le détache (aucun coût dans les limbes).
 */

/* VARIABLES */
// Configurations
const {
    ENABLED, RADIUS, STEP, REFERENCE_HEIGHT, DISTORT, FLOW_SCALE, GRAIN, GRAIN_SCALE, WEAVE, WEAVE_SCALE, STRENGTH
} = PAINT_FILTER;

/* SHADER */
// Fragment : déformation, Kuwahara à quatre secteurs, grain et trame
Effect.ShadersStore["paintFilterFragmentShader"] = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec2 texelSize;    // Taille d'un pixel (UV)
uniform float stepSize;    // Écart entre deux échantillons (pixels)
uniform float distort;     // Déformation des touches (pixels)
uniform float flowScale;   // Taille des déformations (pixels)
uniform float grain;
uniform float grainScale;
uniform float weave;
uniform float weaveScale;
uniform float strength;

// Bruit de valeur 2D
float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}
float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main(void) {
    vec2 pixel = vUV / texelSize;
    // Déformation : le centre du filtre glisse selon un bruit doux
    vec2 flow = vec2(noise(pixel / flowScale), noise(pixel / flowScale + 31.7)) - 0.5;
    vec2 center = vUV + flow * distort * 2.0 * texelSize;

    // Kuwahara : moyenne et variance des quatre carrés qui se touchent au centre
    vec3 mean[4];
    vec3 square[4];
    for( int k = 0; k < 4; k++ ) {
        mean[k] = vec3(0.0);
        square[k] = vec3(0.0);
    }
    for( int j = -RADIUS; j <= RADIUS; j++ ) {
        for( int i = -RADIUS; i <= RADIUS; i++ ) {
            // Ramené entre 0 et 1 (image déjà tonemappée) : un pixel invalide (NaN) ne noircit pas tout un carré
            vec3 c = clamp(texture2D(textureSampler, center + vec2(float(i), float(j)) * stepSize * texelSize).rgb, 0.0, 1.0);
            vec3 c2 = c * c;
            if( i <= 0 && j <= 0 ) { mean[0] += c; square[0] += c2; }
            if( i >= 0 && j <= 0 ) { mean[1] += c; square[1] += c2; }
            if( i >= 0 && j >= 0 ) { mean[2] += c; square[2] += c2; }
            if( i <= 0 && j >= 0 ) { mean[3] += c; square[3] += c2; }
        }
    }
    float count = float((RADIUS + 1) * (RADIUS + 1));
    vec3 painted = vec3(0.0);
    float best = 1e9;
    for( int k = 0; k < 4; k++ ) {
        vec3 m = mean[k] / count;
        vec3 v = abs(square[k] / count - m * m);
        float variance = v.r + v.g + v.b;
        if( variance < best ) {
            best = variance;
            painted = m;
        }
    }

    // Toile : grain irrégulier et trame croisée
    float canvasGrain = (noise(pixel / grainScale) - 0.5) * grain;
    float canvasWeave = sin(pixel.x * 3.14159 / weaveScale) * sin(pixel.y * 3.14159 / weaveScale) * weave;
    painted *= 1.0 + canvasGrain + canvasWeave;

    vec3 original = texture2D(textureSampler, vUV).rgb;
    gl_FragColor = vec4(mix(original, painted, strength), 1.0);
}`;

/* POST-TRAITEMENT */
// Ajouté à la caméra du joueur après le pipeline de l'atmosphère : il travaille sur l'image finale
export const paintFilter = ENABLED ? new PostProcess(
    "paintFilter", "paintFilter",
    ["texelSize", "stepSize", "distort", "flowScale", "grain", "grainScale", "weave", "weaveScale", "strength"],
    null, 1, null, Texture.BILINEAR_SAMPLINGMODE, scene.getEngine(), false, `#define RADIUS ${RADIUS}`
) : null;
// Réglages envoyés au shader à chaque image ; tailles proportionnelles à la hauteur de l'écran
const texelSize = new Vector2();
if( paintFilter ) paintFilter.onApply = (effect) => {
    const scale = paintFilter.height / REFERENCE_HEIGHT;
    texelSize.set(1 / paintFilter.width, 1 / paintFilter.height);
    effect.setVector2("texelSize", texelSize);
    effect.setFloat("stepSize", STEP * scale);
    effect.setFloat("distort", DISTORT * scale);
    effect.setFloat("flowScale", FLOW_SCALE * scale);
    effect.setFloat("grain", GRAIN);
    effect.setFloat("grainScale", GRAIN_SCALE * scale);
    effect.setFloat("weave", WEAVE);
    effect.setFloat("weaveScale", WEAVE_SCALE * scale);
    effect.setFloat("strength", STRENGTH);
};

/* CONTRÔLES */
// Attache le filtre à la caméra (à la fin de la chaîne, après le pipeline) ou l'en détache
let attached = false;
export function setPaintFilterActive(active:boolean):void {
    if( !paintFilter || active === attached ) return;
    if( active ) playerCamera.attachPostProcess(paintFilter);
    else playerCamera.detachPostProcess(paintFilter);
    attached = active;
}
