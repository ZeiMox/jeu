import {
    DynamicTexture, type MaterialDefines, MaterialPluginBase, RegisterMaterialPlugin, StandardMaterial, Texture, type UniformBuffer
} from "@babylonjs/core";
import { scene } from "./base.ts";
import { BRUSH } from "./config.ts";

/*
    Texture « coups de pinceau » : générée une fois dans un canvas (aucune image téléchargée), répétable.
    Un fond clair couvert de coups de pinceau allongés, plus sombres ou plus clairs, presque tous dans la même
    direction. Un plugin la projette sur chaque matériau éclairé sans texture, en coordonnées du monde :
    la couleur plate du matériau devient une surface peinte, que le filtre peinture (paint_filter.ts)
    regroupe ensuite en touches.
 */

/* VARIABLES */
// Configurations
const {
    ENABLED, SIZE, BASE, DABS, LENGTH_MIN, LENGTH_MAX, WIDTH_MIN, WIDTH_MAX, VALUE_MIN, VALUE_MAX,
    ALPHA_MIN, ALPHA_MAX, ANGLE, ANGLE_SPREAD, LEVEL, WORLD_SIZE, SEED
} = BRUSH;
// Générateur pseudo-aléatoire à graine (mulberry32) : la même texture à chaque partie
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

/* TEXTURE */
export const brushTexture = new DynamicTexture("brush.texture", SIZE, scene, true);
{
    const context = brushTexture.getContext() as CanvasRenderingContext2D;
    // Fond
    context.fillStyle = `rgb(${BASE}, ${BASE}, ${BASE})`;
    context.fillRect(0, 0, SIZE, SIZE);
    // Coups de pinceau : rectangles arrondis tournés, dessinés aussi de l'autre côté des bords (texture répétable)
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

// Force actuelle des coups de pinceau (0 : couleur plate) ; réglée par game/paint_style.ts selon la zone
let brushStrength = 0;

/* APPLICATION */
// Plugin des matériaux standard : la couleur est multipliée par les coups de pinceau, projetés selon les trois
// axes du monde (projection triplanaire). Les touches ont ainsi la même taille sur tous les objets, quels que soient
// leurs UV ou leur échelle. Les matériaux lumineux sans éclairage (flammes, halos) et ceux qui ont déjà une texture
// restent tels quels.
class BrushPlugin extends MaterialPluginBase {
    constructor(material:StandardMaterial) {
        super(material, "Brush", 200, { BRUSH:false });
        this._enable(true);
    }
    getClassName():string {
        return "BrushPlugin";
    }
    // Actif seulement pour un matériau éclairé, sans texture diffuse
    prepareDefines(defines:MaterialDefines):void {
        const material = this._material as StandardMaterial;
        defines["BRUSH"] = !material.disableLighting && !material.diffuseTexture;
    }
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
    // Échantillonnage triplanaire (normale de la face, calculée par les dérivées de la position)
    getCustomCode(shaderType:string) {
        if( shaderType !== "fragment" ) return null;
        return {
            CUSTOM_FRAGMENT_DEFINITIONS: `
#ifdef BRUSH
uniform sampler2D brushSampler;
float brushStrokes(vec3 position) {
    // Sans normalize : sur une arête très fine ou lointaine, le produit vectoriel peut être nul (NaN → carrés noirs)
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
// Force des coups de pinceau (uniform : pas de recompilation des matériaux quand elle change)
export function setBrushStrength(strength:number):void {
    brushStrength = strength;
}
// Tous les matériaux standard créés ensuite reçoivent le plugin
if( ENABLED ) {
    RegisterMaterialPlugin("Brush", material => material instanceof StandardMaterial ? new BrushPlugin(material) : null);
}
