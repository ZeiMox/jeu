import { Color3, DynamicTexture, type Mesh, MeshBuilder, StandardMaterial, type TransformNode } from "@babylonjs/core";
import { scene } from "../base.ts";

/*
    Outil commun : un ciel peint autour d'une zone.
    Un grand dôme vu de l'intérieur, dont la texture est dessinée dans un canvas : dégradé vertical
    (haut → milieu → horizon) et longues traînées de nuages. Il ignore lumières et brouillard ;
    son horizon a la couleur du brouillard pour que le décor lointain s'y fonde.
 */

/* TYPES */
export type SkyOptions = {
    diameter    : number,
    top         : Color3,
    middle      : Color3,
    horizon     : Color3,
    streaks     : number,  // Nombre de traînées de nuages
    streakColor : string,  // Couleur CSS (avec transparence)
    textureSize : number,
    random      : () => number,
};

/* GÉNÉRATION */
export function createSky(name:string, parent:TransformNode, options:SkyOptions):Mesh {
    const { diameter, top, middle, horizon, streaks, streakColor, textureSize, random } = options;
    // Texture : le zénith en haut du dessin, l'horizon au milieu (la moitié basse reste à l'horizon)
    const texture = new DynamicTexture(`${name}.texture`, textureSize, scene, true);
    const ctx = texture.getContext() as CanvasRenderingContext2D;
    // Sur la sphère, le haut de l'image arrive en bas : on dessine retourné
    ctx.translate(0, textureSize);
    ctx.scale(1, -1);
    const gradient = ctx.createLinearGradient(0, 0, 0, textureSize);
    gradient.addColorStop(0, top.toHexString());
    gradient.addColorStop(.32, middle.toHexString());
    gradient.addColorStop(.5, horizon.toHexString());
    gradient.addColorStop(1, horizon.toHexString());
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, textureSize, textureSize);
    // Traînées : ellipses très allongées et floues, surtout près de l'horizon
    ctx.fillStyle = streakColor;
    ctx.filter = `blur(${textureSize / 128}px)`;
    for( let i = 0; i < streaks; i++ ) {
        const y = textureSize * (.12 + Math.sqrt(random()) * .36);
        const x = random() * textureSize;
        const width = textureSize * (.15 + random() * .35);
        const height = textureSize * (.004 + random() * .012);
        // Dessinées deux fois pour que la texture se raccorde à gauche et à droite
        for( const shift of [0, -textureSize, textureSize] ) {
            ctx.beginPath();
            ctx.ellipse(x + shift, y, width / 2, height, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    texture.update();
    // Dôme
    const material = new StandardMaterial(`${name}.material`, scene);
    material.emissiveTexture = texture;
    material.diffuseColor    = Color3.Black();
    material.specularColor   = Color3.Black();
    material.disableLighting = true;
    material.backFaceCulling = false;
    material.fogEnabled      = false;
    const dome = MeshBuilder.CreateSphere(name, { diameter, segments:24 }, scene);
    dome.material         = material;
    dome.isPickable       = false;
    dome.infiniteDistance = true; // Toujours centré sur la caméra
    dome.parent           = parent;
    return dome;
}
