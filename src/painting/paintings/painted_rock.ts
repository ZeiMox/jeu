import { type Color3, Mesh, VertexData } from "@babylonjs/core";
import { scene } from "../base.ts";

/*
    Outil commun : un rocher « peint » généré en code.
    Un tronc de prisme irrégulier (anneaux de points bruités), à facettes plates, avec des strates
    de couleur (sombre / clair) et de la mousse sur le dessus. Le dessus est plat, à la hauteur 0 :
    on peut marcher dessus. Le rocher descend jusqu'à -height.
 */

/* TYPES */
export type RockOptions = {
    radiusTop   : number,
    radiusBottom: number,
    height      : number,
    sides       : number,
    rings       : number,
    jitter      : number,   // Irrégularité des facettes (part du rayon)
    dark        : Color3,
    light       : Color3,
    moss        : Color3,
    strata      : number,   // Fréquence des strates (par unité de hauteur)
    random      : () => number,
};

/* GÉNÉRATION */
export function createPaintedRock(name:string, options:RockOptions):Mesh {
    const { radiusTop, radiusBottom, height, sides, rings, jitter, dark, light, moss, strata, random } = options;
    const positions:number[] = [];
    const colors:number[]    = [];
    const indices:number[]   = [];
    // Couleur d'un point : strates selon la hauteur, un peu de hasard
    const pushColor = (y:number, isMoss:boolean) => {
        const band = (Math.sin(y * strata * Math.PI * 2) + 1) / 2;
        const mix  = Math.min(Math.max(band * .7 + random() * .3, 0), 1);
        const color = isMoss ? moss.scale(.85 + random() * .3) : dark.scale(1 - mix).add(light.scale(mix));
        colors.push(color.r, color.g, color.b, 1);
    };
    // Anneaux du bas (r = 0) vers le haut (r = rings) ; le dernier est le bord du dessus
    const angleOffset = random() * Math.PI * 2;
    for( let r = 0; r <= rings; r++ ) {
        const t = r / rings;
        const top = r === rings;
        // Hauteur de l'anneau, un peu décalée (sauf le bas et le haut)
        const step = height / rings;
        // Anneaux resserrés vers le haut : plus de détail dans la partie visible
        const yBase = -height * (1 - t) * (1 - t) + (r > 0 && !top ? (random() - .5) * step * (1 - t) * .5 : 0);
        const radius = radiusBottom + (radiusTop - radiusBottom) * t;
        for( let s = 0; s < sides; s++ ) {
            const angle = angleOffset + (s + (random() - .5) * .3) / sides * Math.PI * 2;
            // Au bord du dessus, seulement vers l'extérieur : jamais de vide sous les pieds
            const noise = top ? random() * jitter * .5 : (random() - .5) * 2 * jitter;
            const rr = radius * (1 + noise);
            const y = top ? -random() * .04 : yBase;
            positions.push(Math.cos(angle) * rr, y, Math.sin(angle) * rr);
            pushColor(y, false);
        }
    }
    // Faces des côtés : deux triangles entre deux anneaux
    for( let r = 0; r < rings; r++ ) {
        for( let s = 0; s < sides; s++ ) {
            const a = r * sides + s;
            const b = r * sides + (s + 1) % sides;
            const c = a + sides;
            const d = b + sides;
            indices.push(a, b, c, b, d, c);
        }
    }
    // Dessus : éventail autour d'un centre plat, couvert de mousse.
    // Le bord du dessus est dupliqué : brun pour les flancs, mousse pour le dessus (pas de dégradé sur les flancs)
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
    // Maillage, puis facettes plates (look peinture)
    const mesh = new Mesh(name, scene);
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
