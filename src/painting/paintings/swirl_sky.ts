import { Color3, Effect, type Mesh, MeshBuilder, ShaderMaterial, type TransformNode, Vector3, Vector4 } from "@babylonjs/core";
import { scene } from "../base.ts";

//réglage du ciel
export type Vortex = { direction:Vector3, radius:number, strength:number, spin:number };
export type Star   = { direction:Vector3, size:number };
//fonction qui modif le ciel pendant le jeu
export type SwirlSkyOptions = {
    diameter   : number,
    top        : Color3,
    horizon    : Color3,
    stroke     : Color3,
    light      : Color3,
    starColor  : Color3,
    moonColor  : Color3,
    deadCanvas : Color3,
    deadStroke : Color3,
    scale      : number,
    stripes    : number,
    drift      : number,
    vortices   : Vortex[],
    stars      : Star[],
    moon       : Star,
    paint      : { max:number, radius:number, maxRadius:number, spread:number, tint:number, merge:number },
    userVortex : { max:number, radius:number, strength:number, spin:number, grow:number, life:number },
    userStar   : { max:number, sizeMin:number, sizeMax:number, grow:number, life:number },
};
export type SwirlSky = {
    dome     : Mesh,
    update   : (dt:number) => void,
    setAlive : (alive:number) => void,
    addPaint : (direction:Vector3, color:Color3) => void,
    addVortex: (direction:Vector3) => void,
    addStar  : (direction:Vector3, color:Color3) => void,
};
//trace par un tir
type Trace = { direction:Vector3, size:number, color:Color3, strength:number, target:number, spin:number };

//code du ciel 
Effect.ShadersStore["swirlSkyVertexShader"] = `
precision highp float;
attribute vec3 position;
uniform mat4 worldViewProjection;
varying vec3 vDirection;
void main(void) {
    vDirection  = position;
    gl_Position = worldViewProjection * vec4(position, 1.0);
}`;
Effect.ShadersStore["swirlSkyFragmentShader"] = `
precision highp float;
varying vec3 vDirection;
uniform float time;
uniform float alive;
uniform vec3 colorTop;
uniform vec3 colorHorizon;
uniform vec3 colorStroke;
uniform vec3 colorLight;
uniform vec3 starColor;
uniform vec3 moonColor;
uniform vec3 deadCanvas;
uniform vec3 deadStroke;
uniform float scale;
uniform float stripes;
uniform float drift;
uniform float tint;
uniform vec4 vortexAxes[VORTICES];
uniform vec3 vortexParams[VORTICES];
uniform vec4 stars[STARS];
uniform float starLife[STARS];
uniform vec4 moon;
uniform float moonLife;
uniform vec4 paints[PAINTS];
uniform vec4 paintColors[PAINTS];
uniform vec4 userVortices[USER_VORTICES];
uniform vec2 userVortexParams[USER_VORTICES];
uniform vec4 userStars[USER_STARS];
uniform vec4 userStarColors[USER_STARS];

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
vec3 rotateAround(vec3 p, vec3 axis, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return p * c + cross(axis, p) * s + axis * dot(axis, p) * (1.0 - c);
}
float angle2(vec3 a, vec3 b, float size) {
    return 2.0 * max(1.0 - dot(a, b), 0.0) / (size * size);
}

void main(void) {
    vec3 direction = normalize(vDirection);
    float height = max(direction.y, 0.0);

    float life = alive;
    vec3 tintSum = vec3(0.0);
    float tintWeight = 0.0;
    for( int i = 0; i < PAINTS; i++ ) {
        if( paintColors[i].a <= 0.0 ) continue;
        float w = exp(-angle2(direction, paints[i].xyz, paints[i].w)) * paintColors[i].a;
        life += w;
        tintSum += paintColors[i].rgb * w;
        tintWeight += w;
    }
    life = clamp(life, 0.0, 1.0);

    vec3 p = rotateAround(direction, vec3(0.0, 1.0, 0.0), time * drift * life);
    float swirlGlow = 0.0;
    for( int i = 0; i < VORTICES; i++ ) {
        if( vortexAxes[i].w <= 0.0 ) continue;
        float weight = exp(-angle2(direction, vortexAxes[i].xyz, vortexParams[i].x)) * vortexAxes[i].w;
        p = rotateAround(p, vortexAxes[i].xyz, weight * (vortexParams[i].y + time * vortexParams[i].z));
        swirlGlow = max(swirlGlow, weight);
    }
    for( int i = 0; i < USER_VORTICES; i++ ) {
        if( userVortexParams[i].x == 0.0 ) continue;
        float weight = exp(-angle2(direction, userVortices[i].xyz, userVortices[i].w));
        p = rotateAround(p, userVortices[i].xyz, weight * (userVortexParams[i].x + time * userVortexParams[i].y));
        swirlGlow = max(swirlGlow, weight * min(abs(userVortexParams[i].x) * 0.25, 1.0));
    }
    vec3 q = p * scale;
    float band = sin(q.y * stripes + noise(q * 2.0) * 3.0) * 0.5 + 0.5;
    float dabs = smoothstep(0.35, 0.65, noise(q * 6.0 + vec3(0.0, q.y * 4.0, 0.0)));
    float stroke = smoothstep(0.55, 0.85, band) * dabs;
    float aboveHorizon = smoothstep(-0.05, 0.08, direction.y);

    vec3 aliveColor = mix(colorHorizon, colorTop, smoothstep(0.0, 0.65, height));
    vec3 strokeColor = mix(colorStroke, colorLight, swirlGlow * 0.8);
    aliveColor = mix(aliveColor, strokeColor, stroke * (0.45 + 0.4 * swirlGlow) * aboveHorizon);
    if( tintWeight > 0.0 ) {
        vec3 tintColor = tintSum / tintWeight;
        aliveColor = mix(aliveColor, tintColor * (0.6 + 0.6 * stroke), tint * min(tintWeight, 1.0));
    }
    vec3 deadColor = mix(deadCanvas, deadStroke, stroke * (0.35 + 0.4 * swirlGlow) * aboveHorizon);
    vec3 color = mix(deadColor, aliveColor, life);

    for( int i = 0; i < STARS; i++ ) {
        if( starLife[i] <= 0.0 ) continue;
        float a = sqrt(angle2(direction, stars[i].xyz, stars[i].w));
        float core  = exp(-a * a * 4.0);
        float rings = (sin(a * 5.0 - time * 1.5 + float(i)) * 0.5 + 0.5) * exp(-a * 0.6) * step(1.0, a);
        color += starColor * (core * 1.6 + rings * 0.22) * starLife[i];
    }
    for( int i = 0; i < USER_STARS; i++ ) {
        if( userStarColors[i].a <= 0.0 ) continue;
        float a = sqrt(angle2(direction, userStars[i].xyz, userStars[i].w));
        float core  = exp(-a * a * 4.0);
        float rings = (sin(a * 5.0 - time * 1.5 + float(i)) * 0.5 + 0.5) * exp(-a * 0.6) * step(1.0, a);
        color += userStarColors[i].rgb * (core * 1.8 + rings * 0.25) * userStarColors[i].a;
    }
    if( moonLife > 0.0 ) {
        float moonAngle = sqrt(angle2(direction, moon.xyz, moon.w));
        vec3 offset = normalize(moon.xyz + vec3(-0.35, 0.2, 0.0) * moon.w);
        float hole = sqrt(angle2(direction, offset, moon.w));
        float crescent = smoothstep(1.0, 0.85, moonAngle) * smoothstep(0.75, 0.9, hole);
        float halo = exp(-moonAngle * 0.5) * (sin(moonAngle * 4.0 - time) * 0.25 + 0.75) * step(1.0, moonAngle);
        color += moonColor * (crescent * 1.8 + halo * 0.35) * moonLife;
    }

    gl_FragColor = vec4(color, 1.0);
}`;

//gestions des trainés laissées par les tirs
function weight(direction:Vector3, center:Vector3, size:number):number {
    return Math.exp(-2 * (1 - Vector3.Dot(direction, center)) / (size * size));
}
function pushTrace(list:Trace[], trace:Trace, max:number):void {
    list.push(trace);
    if( list.length > max ) list.shift();
}
function packTraces(list:Trace[], max:number, pack:(trace:Trace) => number[]):number[] {
    const values:number[] = [];
    for( let i = 0; i < max; i++ ) values.push(...(list[i] ? pack(list[i]) : [0, 0, 0, 0]));
    return values;
}
//création du ciel
export function createSwirlSky(name:string, parent:TransformNode, options:SwirlSkyOptions):SwirlSky {
    const {
        diameter, top, horizon, stroke, light, starColor, moonColor, deadCanvas, deadStroke,
        scale, stripes, drift, vortices, stars, moon, paint, userVortex, userStar,
    } = options;
    const vortexAxes = vortices.map(v => v.direction.normalizeToNew());
    const starAxes   = stars.map(s => s.direction.normalizeToNew());
    const moonAxis   = moon.direction.normalizeToNew();
    let time  = 0;
    let alive = 0;
    const paints:Trace[]       = [];
    const userVortices:Trace[] = [];
    const userStars:Trace[]    = [];
//matériaux du ciel
    const material = new ShaderMaterial(`${name}.material`, scene, "swirlSky", {
        attributes: ["position"],
        uniforms  : [
            "worldViewProjection", "time", "alive", "colorTop", "colorHorizon", "colorStroke", "colorLight", "starColor", "moonColor",
            "deadCanvas", "deadStroke", "scale", "stripes", "drift", "tint", "vortexAxes", "vortexParams", "stars", "starLife",
            "moon", "moonLife", "paints", "paintColors", "userVortices", "userVortexParams", "userStars", "userStarColors",
        ],
        defines   : [
            `#define VORTICES ${vortices.length}`, `#define STARS ${stars.length}`, `#define PAINTS ${paint.max}`,
            `#define USER_VORTICES ${userVortex.max}`, `#define USER_STARS ${userStar.max}`,
        ],
    });
    material.backFaceCulling = false;
    material.setColor3("colorTop", top);
    material.setColor3("colorHorizon", horizon);
    material.setColor3("colorStroke", stroke);
    material.setColor3("colorLight", light);
    material.setColor3("starColor", starColor);
    material.setColor3("moonColor", moonColor);
    material.setColor3("deadCanvas", deadCanvas);
    material.setColor3("deadStroke", deadStroke);
    material.setFloat("scale", scale);
    material.setFloat("stripes", stripes);
    material.setFloat("drift", drift);
    material.setFloat("tint", paint.tint);
    material.setArray3("vortexParams", vortices.flatMap(v => [v.radius, v.strength, v.spin]));
    material.setArray4("stars", stars.flatMap((s, i) => [...starAxes[i].asArray(), s.size]));
    material.setVector4("moon", new Vector4(moonAxis.x, moonAxis.y, moonAxis.z, moon.size));

    //sphère qui entoure le joueur
    const dome = MeshBuilder.CreateSphere(name, { diameter, segments:32 }, scene);
    dome.material         = material;
    dome.isPickable       = false;
    dome.infiniteDistance = true;
    dome.parent           = parent;

    function lifeAt(direction:Vector3):number {
        let life = alive;
        for( const trace of paints ) life += weight(direction, trace.direction, trace.size) * trace.strength;
        return Math.min(life, 1);
    }
    function upload():void {
        material.setFloat("time", time);
        material.setFloat("alive", alive);
        material.setArray4("vortexAxes", vortexAxes.flatMap(axis => [...axis.asArray(), lifeAt(axis)]));
        material.setFloats("starLife", starAxes.map(lifeAt));
        material.setFloat("moonLife", lifeAt(moonAxis));
        material.setArray4("paints", packTraces(paints, paint.max, t => [...t.direction.asArray(), t.size]));
        material.setArray4("paintColors", packTraces(paints, paint.max, t => [...t.color.asArray(), t.strength]));
        material.setArray4("userVortices", packTraces(userVortices, userVortex.max, t => [...t.direction.asArray(), t.size]));
        const vortexParams:number[] = [];
        for( let i = 0; i < userVortex.max; i++ ) {
            const trace = userVortices[i];
            vortexParams.push(trace ? trace.spin * userVortex.strength * trace.strength : 0, trace ? trace.spin * userVortex.spin : 0);
        }
        material.setArray2("userVortexParams", vortexParams);
        material.setArray4("userStars", packTraces(userStars, userStar.max, t => [...t.direction.asArray(), t.size]));
        material.setArray4("userStarColors", packTraces(userStars, userStar.max, t => [...t.color.asArray(), t.strength]));
    }
    upload();

    //on ajoute de la couleur dans le ciel
    function addLife(direction:Vector3, color:Color3, strength:number, size:number):void {
        if( paints.length >= paint.max ) {
            let nearest = paints[0];
            for( const trace of paints ) {
                if( Vector3.Dot(trace.direction, direction) > Vector3.Dot(nearest.direction, direction) ) nearest = trace;
            }
            if( Math.acos(Math.min(Vector3.Dot(nearest.direction, direction), 1)) < paint.merge ) {
                Color3.LerpToRef(nearest.color, color, .5, nearest.color);
                nearest.size = Math.min(nearest.size * 1.15, paint.maxRadius);
                return;
            }
        }
        pushTrace(paints, { direction:direction.normalizeToNew(), size, color:color.clone(), strength:0, target:strength, spin:0 }, paint.max);
    }

    //on anime le ciel et lui ajoute des élements 
    return {
        dome,
        update: (dt:number) => {
            time += dt;
            for( const trace of paints ) {
                trace.strength = Math.min(trace.strength + dt, trace.target);
                trace.size = Math.min(trace.size + paint.spread * dt, paint.maxRadius);
            }
            for( const trace of userVortices ) trace.strength = Math.min(trace.strength + userVortex.grow * dt, 1);
            for( const trace of userStars ) trace.strength = Math.min(trace.strength + userStar.grow * dt, 1);
            upload();
        },
        setAlive: (value:number) => {
            alive = value;
        },
        addPaint: (direction:Vector3, color:Color3) => addLife(direction, color, 1, paint.radius),
        addVortex: (direction:Vector3) => {
            const spin = Math.random() < .5 ? -1 : 1;
            pushTrace(userVortices, { direction:direction.normalizeToNew(), size:userVortex.radius, color:light, strength:0, target:1, spin }, userVortex.max);
            addLife(direction, light, userVortex.life, userVortex.radius * 1.5);
        },
        addStar: (direction:Vector3, color:Color3) => {
            const size = userStar.sizeMin + Math.random() * (userStar.sizeMax - userStar.sizeMin);
            pushTrace(userStars, { direction:direction.normalizeToNew(), size, color:color.scale(2), strength:0, target:1, spin:0 }, userStar.max);
            addLife(direction, Color3.Lerp(stroke, color, .25), userStar.life, size * 6);
        },
    };
}
