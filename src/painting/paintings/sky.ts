import { Color3, DynamicTexture, type Mesh, MeshBuilder, StandardMaterial, type TransformNode } from "@babylonjs/core";
import { scene } from "../base.ts";


//réglages du ciel
export type SkyOptions = {
    diameter    : number,
    top         : Color3,
    middle      : Color3,
    horizon     : Color3,
    streaks     : number,
    streakColor : string,
    textureSize : number,
    random      : () => number,
};


//on créer le ciel autour d'une zone
export function createSky(name:string, parent:TransformNode, options:SkyOptions):Mesh {
    const { diameter, top, middle, horizon, streaks, streakColor, textureSize, random } = options;
    const texture = new DynamicTexture(`${name}.texture`, textureSize, scene, true);
    const ctx = texture.getContext() as CanvasRenderingContext2D;
    ctx.translate(0, textureSize);
    ctx.scale(1, -1);
    const gradient = ctx.createLinearGradient(0, 0, 0, textureSize); // dégradé
    gradient.addColorStop(0, top.toHexString());
    gradient.addColorStop(.32, middle.toHexString());
    gradient.addColorStop(.5, horizon.toHexString());
    gradient.addColorStop(1, horizon.toHexString());
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, textureSize, textureSize);
    ctx.fillStyle = streakColor; //trainées de nuages placé au hasard
    ctx.filter = `blur(${textureSize / 128}px)`;
    for( let i = 0; i < streaks; i++ ) {
        const y = textureSize * (.12 + Math.sqrt(random()) * .36);
        const x = random() * textureSize;
        const width = textureSize * (.15 + random() * .35);
        const height = textureSize * (.004 + random() * .012);
        for( const shift of [0, -textureSize, textureSize] ) {
            ctx.beginPath();
            ctx.ellipse(x + shift, y, width / 2, height, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    texture.update();
    //matériaux visible et sans brouillard 
    const material = new StandardMaterial(`${name}.material`, scene);
    material.emissiveTexture = texture;
    material.diffuseColor    = Color3.Black();
    material.specularColor   = Color3.Black();
    material.disableLighting = true;
    material.backFaceCulling = false;
    material.fogEnabled      = false;
    //sphére qui entoure le joueur
    const dome = MeshBuilder.CreateSphere(name, { diameter, segments:24 }, scene);
    dome.material         = material;
    dome.isPickable       = false;
    dome.infiniteDistance = true;
    dome.parent           = parent;
    return dome;
}
