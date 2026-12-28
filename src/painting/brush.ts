import {
    DynamicTexture, type MaterialDefines, MaterialPluginBase, RegisterMaterialPlugin, StandardMaterial, Texture, type UniformBuffer
} from "@babylonjs/core";
import { scene } from "./base.ts";
import { BRUSH } from "./config.ts";

// réglage puis création au hasard d'un graine pour une texture identique à chaque partie
const {
    ENABLED, SIZE, BASE, DABS, LENGTH_MIN, LENGTH_MAX, WIDTH_MIN, WIDTH_MAX, VALUE_MIN, VALUE_MAX,
    ALPHA_MIN, ALPHA_MAX, ANGLE, ANGLE_SPREAD, LEVEL, WORLD_SIZE, SEED
} = BRUSH;
let seed = SEED;
function random():number {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function between(min:number, max:number):number {
    return min + random() * (max - min);
}

// texture des coups de pinceau  
export const brushTexture = new DynamicTexture("brush.texture", SIZE, scene, true);
{
    const context = brushTexture.getContext() as CanvasRenderingContext2D;
    context.fillStyle = `rgb(${BASE}, ${BASE}, ${BASE})`;
    context.fillRect(0, 0, SIZE, SIZE);
    for( let i = 0; i < DABS; i++ ) {
        const x = random() * SIZE;
        const y = random() * SIZE;
        const length = between(LENGTH_MIN, LENGTH_MAX);
        const width  = between(WIDTH_MIN, WIDTH_MAX);
        const angle  = ANGLE + (random() * 2 - 1) * ANGLE_SPREAD;
        const value  = Math.round(between(VALUE_MIN, VALUE_MAX));
        context.fillStyle = `rgba(${value}, ${value}, ${value}, ${between(ALPHA_MIN, ALPHA_MAX)})`;
        for( const dx of [-SIZE, 0, SIZE] ) for( const dy of [-SIZE, 0, SIZE] ) {
            context.save();
            context.translate(x + dx, y + dy);
            context.rotate(angle);
            context.beginPath();
            context.roundRect(-length / 2, -width / 2, length, width, width / 2);
            context.fill();
            context.restore();
        }
    }
    brushTexture.update();
}
brushTexture.wrapU = Texture.WRAP_ADDRESSMODE;
brushTexture.wrapV = Texture.WRAP_ADDRESSMODE;

// pour forcer l'effet
let brushStrength = 0;


//plugin pour ajouter un shader sur le standardMaterial
class BrushPlugin extends MaterialPluginBase {
    constructor(material:StandardMaterial) {
        super(material, "Brush", 200, { BRUSH:false });
        this._enable(true);
    }
    getClassName():string {
        return "BrushPlugin";
    }
    //effets pour les material avec de la lumière et sans texture de couleur
    prepareDefines(defines:MaterialDefines):void {
        const material = this._material as StandardMaterial;
        defines["BRUSH"] = !material.disableLighting && !material.diffuseTexture;
    }

    //ce qu'on envoie au shader
    getSamplers(samplers:string[]):void {
        samplers.push("brushSampler");
    }
    getUniforms() {
        return {
            ubo     : [
                { name:"brushWorldSize", size:1, type:"float" },
                { name:"brushLevel", size:1, type:"float" },
                { name:"brushStrength", size:1, type:"float" },
            ],
            fragment: "#ifdef BRUSH\nuniform float brushWorldSize;\nuniform float brushLevel;\nuniform float brushStrength;\n#endif",
        };
    }
    isReadyForSubMesh():boolean {
        return brushTexture.isReady();
    }
    bindForSubMesh(uniformBuffer:UniformBuffer):void {
        uniformBuffer.updateFloat("brushWorldSize", WORLD_SIZE);
        uniformBuffer.updateFloat("brushLevel", LEVEL);
        uniformBuffer.updateFloat("brushStrength", brushStrength);
        uniformBuffer.setTexture("brushSampler", brushTexture);
    }
    getCustomCode(shaderType:string) {
        if( shaderType !== "fragment" ) return null;
        return {
            CUSTOM_FRAGMENT_DEFINITIONS: `
#ifdef BRUSH
uniform sampler2D brushSampler;
float brushStrokes(vec3 position) {
    vec3 normal = abs(cross(dFdx(position), dFdy(position)));
    float largest = max(max(normal.x, normal.y), normal.z);
    vec3 weights = largest > 0.0 ? normal / largest : vec3(0.0, 1.0, 0.0);
    weights = weights * weights * weights * weights;
    weights /= weights.x + weights.y + weights.z;
    vec3 q = position / brushWorldSize;
    return (texture2D(brushSampler, q.zy).r * weights.x
          + texture2D(brushSampler, q.xz).r * weights.y
          + texture2D(brushSampler, q.xy).r * weights.z) * brushLevel;
}
#endif`,
            CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `
#ifdef BRUSH
baseColor.rgb *= mix(1.0, brushStrokes(vPositionW), brushStrength);
#endif`,
        };
    }
}

//on règla la force des effets
export function setBrushStrength(strength:number):void {
    brushStrength = strength;
}
//on ajoute le plugin à chaque standardmaterial
if( ENABLED ) {
    RegisterMaterialPlugin("Brush", material => material instanceof StandardMaterial ? new BrushPlugin(material) : null);
}
