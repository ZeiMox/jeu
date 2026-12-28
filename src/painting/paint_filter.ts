import { Effect, PostProcess, Texture, Vector2 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { PAINT_FILTER } from "./config.ts";
import { playerCamera } from "./player.ts";

const {
    ENABLED, RADIUS, STEP, REFERENCE_HEIGHT, DISTORT, FLOW_SCALE, GRAIN, GRAIN_SCALE, WEAVE, WEAVE_SCALE, STRENGTH
} = PAINT_FILTER;

//code du filtre
Effect.ShadersStore["paintFilterFragmentShader"] = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec2 texelSize;
uniform float stepSize;
uniform float distort;
uniform float flowScale;
uniform float grain;
uniform float grainScale;
uniform float weave;
uniform float weaveScale;
uniform float strength;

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
    vec2 flow = vec2(noise(pixel / flowScale), noise(pixel / flowScale + 31.7)) - 0.5;
    vec2 center = vUV + flow * distort * 2.0 * texelSize;

    vec3 mean[4];
    vec3 square[4];
    for( int k = 0; k < 4; k++ ) {
        mean[k] = vec3(0.0);
        square[k] = vec3(0.0);
    }
    for( int j = -RADIUS; j <= RADIUS; j++ ) {
        for( int i = -RADIUS; i <= RADIUS; i++ ) {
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

    float canvasGrain = (noise(pixel / grainScale) - 0.5) * grain;
    float canvasWeave = sin(pixel.x * 3.14159 / weaveScale) * sin(pixel.y * 3.14159 / weaveScale) * weave;
    painted *= 1.0 + canvasGrain + canvasWeave;

    vec3 original = texture2D(textureSampler, vUV).rgb;
    gl_FragColor = vec4(mix(original, painted, strength), 1.0);
}`;

//créer le filtre seulement si il est activé par la config
export const paintFilter = ENABLED ? new PostProcess(
    "paintFilter", "paintFilter",
    ["texelSize", "stepSize", "distort", "flowScale", "grain", "grainScale", "weave", "weaveScale", "strength"],
    null, 1, null, Texture.BILINEAR_SAMPLINGMODE, scene.getEngine(), false, `#define RADIUS ${RADIUS}`
) : null;

//on envoie les réglages au filtre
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
//active ou désactive le filtre sur la caméra du joueur
let attached = false;
export function setPaintFilterActive(active:boolean):void {
    if( !paintFilter || active === attached ) return;
    if( active ) playerCamera.attachPostProcess(paintFilter);
    else playerCamera.detachPostProcess(paintFilter);
    attached = active;
}
