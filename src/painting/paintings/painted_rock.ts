import { type Color3, Mesh, VertexData } from "@babylonjs/core";
import { scene } from "../base.ts";


//réglages du rocher
export type RockOptions = {
    radiusTop   : number,
    radiusBottom: number,
    height      : number,
    sides       : number,
    rings       : number,
    jitter      : number,
    dark        : Color3,
    light       : Color3,
    moss        : Color3,
    strata      : number,
    random      : () => number,
};


//création d'un rocher irrégulier avec de la mousse
export function createPaintedRock(name:string, options:RockOptions):Mesh {
    const { radiusTop, radiusBottom, height, sides, rings, jitter, dark, light, moss, strata, random } = options;
    const positions:number[] = [];
    const colors:number[]    = [];
    const indices:number[]   = [];
    const pushColor = (y:number, isMoss:boolean) => { //on choisi la couleur d'un point
        const band = (Math.sin(y * strata * Math.PI * 2) + 1) / 2;
        const mix  = Math.min(Math.max(band * .7 + random() * .3, 0), 1);
        const color = isMoss ? moss.scale(.85 + random() * .3) : dark.scale(1 - mix).add(light.scale(mix));
        colors.push(color.r, color.g, color.b, 1);
    };
    const angleOffset = random() * Math.PI * 2; //on place les points en cercle
    for( let r = 0; r <= rings; r++ ) {
        const t = r / rings;
        const top = r === rings;
        const step = height / rings;
        const yBase = -height * (1 - t) * (1 - t) + (r > 0 && !top ? (random() - .5) * step * (1 - t) * .5 : 0);
        const radius = radiusBottom + (radiusTop - radiusBottom) * t;
        for( let s = 0; s < sides; s++ ) {
            const angle = angleOffset + (s + (random() - .5) * .3) / sides * Math.PI * 2;
            const noise = top ? random() * jitter * .5 : (random() - .5) * 2 * jitter;
            const rr = radius * (1 + noise);
            const y = top ? -random() * .04 : yBase;
            positions.push(Math.cos(angle) * rr, y, Math.sin(angle) * rr);
            pushColor(y, false);
        }
    }
    //on fait un triangle pour faire les cotés
    for( let r = 0; r < rings; r++ ) {
        for( let s = 0; s < sides; s++ ) {
            const a = r * sides + s;
            const b = r * sides + (s + 1) % sides;
            const c = a + sides;
            const d = b + sides;
            indices.push(a, b, c, b, d, c);
        }
    }
    //on ferme le dessus du rocher avec de la mousse
    const topRing = positions.length / 3;
    const sideTop = rings * sides;
    for( let s = 0; s < sides; s++ ) {
        const i = (sideTop + s) * 3;
        positions.push(positions[i], positions[i + 1], positions[i + 2]);
        pushColor(0, true);
    }
    const center = positions.length / 3;
    positions.push(0, 0, 0);
    pushColor(0, true);
    for( let s = 0; s < sides; s++ ) indices.push(center, topRing + s, topRing + (s + 1) % sides);
    const mesh = new Mesh(name, scene); //on fait le mesh
    const data = new VertexData();
    data.positions = positions;
    data.indices   = indices;
    data.colors    = colors;
    const normals:number[] = [];
    VertexData.ComputeNormals(positions, indices, normals);
    data.normals = normals;
    data.applyToMesh(mesh);
    mesh.convertToFlatShadedMesh();
    return mesh;
}
