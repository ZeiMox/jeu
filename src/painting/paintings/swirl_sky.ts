import { type Color3, Effect, type Mesh, MeshBuilder, ShaderMaterial, type TransformNode, type Vector3, Vector4 } from "@babylonjs/core";
import { scene } from "../base.ts";

/*
    Ciel tourbillonnant de La Nuit étoilée : un dôme vu de l'intérieur, entièrement peint par un shader.
    - fond bleu nuit, plus clair vers l'horizon ;
    - coups de pinceau : bandes horizontales brisées en touches, que des tourbillons tordent en spirales
      (rotation du point autour de l'axe de chaque tourbillon, plus forte au centre, qui tourne avec le temps) ;
    - étoiles et lune : cœur très lumineux (bloom) entouré d'anneaux concentriques qui pulsent.
    Il ignore lumières et brouillard.
 */

/* TYPES */
export type Vortex = { direction:Vector3, radius:number, strength:number, spin:number };
export type Star   = { direction:Vector3, size:number };
export type SwirlSkyOptions = {
    diameter   : number,
    top        : Color3,  // Zénith
    horizon    : Color3,
    stroke     : Color3,  // Touches de pinceau
    light      : Color3,  // Touches claires au cœur des tourbillons
    starColor  : Color3,  // Peut dépasser 1 (bloom)
    moonColor  : Color3,
    scale      : number,  // Taille des motifs
    stripes    : number,  // Fréquence des bandes de pinceau
    drift      : number,  // Dérive lente de tout le ciel (rad/s)
    vortices   : Vortex[],
    stars      : Star[],
    moon       : Star,
};

/* SHADERS */
// Sommet : on garde la direction du point (le dôme est centré sur la caméra)
Effect.ShadersStore["swirlSkyVertexShader"] = `
precision highp float;
attribute vec3 position;
uniform mat4 worldViewProjection;
varying vec3 vDirection;
void main(void) {
    vDirection  = position;
    gl_Position = worldViewProjection * vec4(position, 1.0);
}`;
// Fragment : fond, touches tordues par les tourbillons, étoiles, lune
Effect.ShadersStore["swirlSkyFragmentShader"] = `
precision highp float;
varying vec3 vDirection;
uniform float time;
uniform vec3 colorTop;
uniform vec3 colorHorizon;
uniform vec3 colorStroke;
uniform vec3 colorLight;
uniform vec3 starColor;
uniform vec3 moonColor;
uniform float scale;
uniform float stripes;
uniform float drift;
uniform vec3 vortexAxes[VORTICES];
uniform vec3 vortexParams[VORTICES];  // rayon, force, vitesse de rotation
uniform vec4 stars[STARS];            // direction, taille
uniform vec4 moon;

// Bruit de valeur 3D
float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// Rotation d'un point autour d'un axe (formule de Rodrigues)
vec3 rotateAround(vec3 p, vec3 axis, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return p * c + cross(axis, p) * s + axis * dot(axis, p) * (1.0 - c);
}

void main(void) {
    vec3 direction = normalize(vDirection);
    float height = max(direction.y, 0.0);

    // Fond : horizon clair, zénith profond
    vec3 color = mix(colorHorizon, colorTop, smoothstep(0.0, 0.65, height));

    // Dérive lente de tout le ciel autour de la verticale
    vec3 p = rotateAround(direction, vec3(0.0, 1.0, 0.0), time * drift);
    // Tourbillons : plus on est près du centre, plus le point tourne (spirale)
    float swirlGlow = 0.0;
    for( int i = 0; i < VORTICES; i++ ) {
        vec3 axis = vortexAxes[i];
        float distance = acos(clamp(dot(direction, axis), -1.0, 1.0)) / vortexParams[i].x;
        float weight = exp(-distance * distance);
        p = rotateAround(p, axis, weight * (vortexParams[i].y + time * vortexParams[i].z));
        swirlGlow = max(swirlGlow, weight);
    }
    // Touches de pinceau : bandes horizontales ondulées, brisées en traits courts
    vec3 q = p * scale;
    float band = sin(q.y * stripes + noise(q * 2.0) * 3.0) * 0.5 + 0.5;
    float dabs = smoothstep(0.35, 0.65, noise(q * 6.0 + vec3(0.0, q.y * 4.0, 0.0)));
    float stroke = smoothstep(0.55, 0.85, band) * dabs;
    vec3 strokeColor = mix(colorStroke, colorLight, swirlGlow * 0.8);
    color = mix(color, strokeColor, stroke * (0.45 + 0.4 * swirlGlow) * smoothstep(-0.05, 0.08, direction.y));

    // Étoiles : cœur lumineux + anneaux qui pulsent
    for( int i = 0; i < STARS; i++ ) {
        float angle = acos(clamp(dot(direction, stars[i].xyz), -1.0, 1.0)) / stars[i].w;
        float core  = exp(-angle * angle * 4.0);
        float rings = (sin(angle * 5.0 - time * 1.5 + float(i)) * 0.5 + 0.5) * exp(-angle * 0.6) * step(1.0, angle);
        color += starColor * (core * 1.6 + rings * 0.22);
    }
    // Lune : croissant (disque moins un disque décalé) dans un halo
    float moonAngle = acos(clamp(dot(direction, moon.xyz), -1.0, 1.0)) / moon.w;
    vec3 offset = normalize(moon.xyz + vec3(-0.35, 0.2, 0.0) * moon.w);
    float hole = acos(clamp(dot(direction, offset), -1.0, 1.0)) / moon.w;
    float crescent = smoothstep(1.0, 0.85, moonAngle) * smoothstep(0.75, 0.9, hole);
    float halo = exp(-moonAngle * 0.5) * (sin(moonAngle * 4.0 - time) * 0.25 + 0.75) * step(1.0, moonAngle);
    color += moonColor * (crescent * 1.8 + halo * 0.35);

    gl_FragColor = vec4(color, 1.0);
}`;

/* GÉNÉRATION */
export function createSwirlSky(name:string, parent:TransformNode, options:SwirlSkyOptions):{ dome:Mesh, setTime:(time:number) => void } {
    const { diameter, top, horizon, stroke, light, starColor, moonColor, scale, stripes, drift, vortices, stars, moon } = options;
    // Matériau : constantes de taille des tableaux en defines
    const material = new ShaderMaterial(`${name}.material`, scene, "swirlSky", {
        attributes: ["position"],
        uniforms  : [
            "worldViewProjection", "time", "colorTop", "colorHorizon", "colorStroke", "colorLight", "starColor", "moonColor",
            "scale", "stripes", "drift", "vortexAxes", "vortexParams", "stars", "moon",
        ],
        defines   : [`#define VORTICES ${vortices.length}`, `#define STARS ${stars.length}`],
    });
    material.backFaceCulling = false;
    material.setFloat("time", 0);
    material.setColor3("colorTop", top);
    material.setColor3("colorHorizon", horizon);
    material.setColor3("colorStroke", stroke);
    material.setColor3("colorLight", light);
    material.setColor3("starColor", starColor);
    material.setColor3("moonColor", moonColor);
    material.setFloat("scale", scale);
    material.setFloat("stripes", stripes);
    material.setFloat("drift", drift);
    material.setArray3("vortexAxes", vortices.flatMap(v => v.direction.normalizeToNew().asArray()));
    material.setArray3("vortexParams", vortices.flatMap(v => [v.radius, v.strength, v.spin]));
    material.setArray4("stars", stars.flatMap(s => [...s.direction.normalizeToNew().asArray(), s.size]));
    const moonDirection = moon.direction.normalizeToNew();
    material.setVector4("moon", new Vector4(moonDirection.x, moonDirection.y, moonDirection.z, moon.size));
    // Dôme
    const dome = MeshBuilder.CreateSphere(name, { diameter, segments:32 }, scene);
    dome.material         = material;
    dome.isPickable       = false;
    dome.infiniteDistance = true; // Toujours centré sur la caméra
    dome.parent           = parent;
    return { dome, setTime:(time:number) => material.setFloat("time", time) };
}
