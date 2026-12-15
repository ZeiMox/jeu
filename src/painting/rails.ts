import { Curve3, Mesh, MeshBuilder, Path3D, Quaternion, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { CORRIDOR, PIT, RAILS } from "./config.ts";
import { isOverHole } from "./corridor/corridor.ts";

/*
    Rails du wagon, construits sur notre propre tracé :
    une spline Catmull-Rom qui passe par les points de contrôle de RAILS.TRACK (courbes, montée sous la voûte,
    plongée dans le puits des enfers, remontée, looping), transformée en Path3D.
    Les deux rails sont extrudés le long du tracé (ExtrudeShape), les traverses et les piliers sont des instances.
    Le module exporte de quoi placer le wagon à n'importe quelle distance du départ, et la liste des arrêts.
 */

/* VARIABLES */
// Configurations
const {
    TRACK, POINTS_PER_SEGMENT, UPRIGHT_DOT, UPRIGHT_CORRECTION, GAUGE, RAIL_SIZE,
    SLEEPER_SPACING, SLEEPER_WIDTH, SLEEPER_HEIGHT, SLEEPER_DEPTH,
    SUPPORT_SPACING, SUPPORT_SIZE, SUPPORT_MIN_GAP, SUPPORT_UPRIGHT, RAIL_COLOR, SLEEPER_COLOR
} = RAILS;
const { MAX_LIGHTS, FLOOR_THICKNESS } = CORRIDOR;

/* ROOT */
export const railsRoot = new TransformNode("rails.root", scene);

/* TRACÉ */
// Spline qui passe exactement par chaque point de contrôle : le point de contrôle i est le point i * POINTS_PER_SEGMENT
const curve  = Curve3.CreateCatmullRomSpline(TRACK.map(point => point.P), POINTS_PER_SEGMENT, false);
const points = curve.getPoints();
// La spline déborde un peu après les virages : hors des trous, le rail ne descend jamais sous le sol du couloir,
// et jamais sous le fond du puits
for( const point of points ) {
    if( point.y < 0 && point.y > -FLOOR_THICKNESS && !isOverHole(point.x, point.z) ) point.y = 0;
    point.y = Math.max(point.y, PIT.FLOOR_Y);
}
const track  = new Path3D(points);
// Longueur totale et distance de chaque point depuis le départ
export const trackLength = track.length();
const distances = track.getDistances();
const tangents  = track.getTangents();

/* ORIENTATION LE LONG DU RAIL */
// « Haut » de chaque point : transporté d'un point à l'autre (il suit le looping et le met à l'envers),
// puis ramené doucement vers la verticale quand le wagon est à peu près droit (pas de roulis parasite)
const ups:Vector3[] = [];
const rotations:Quaternion[] = [];
points.forEach((_, i) => {
    const tangent = tangents[i];
    const previous = i === 0 ? Vector3.Up() : ups[i - 1];
    // Transport : on retire du « haut » précédent sa composante le long de la tangente
    const up = previous.subtract(tangent.scale(Vector3.Dot(previous, tangent))).normalize();
    // Correction vers la verticale
    if( Vector3.Dot(up, Vector3.Up()) > UPRIGHT_DOT ) {
        const vertical = Vector3.Up().subtract(tangent.scale(tangent.y)).normalize();
        Vector3.LerpToRef(up, vertical, UPRIGHT_CORRECTION, up);
        up.normalize();
    }
    ups.push(up);
    // Rotation complète : droite, haut, avant
    const right = Vector3.Cross(up, tangent).normalize();
    const trueUp = Vector3.Cross(tangent, right).normalize();
    rotations.push(Quaternion.RotationQuaternionFromAxis(right, trueUp, tangent));
});

/* POSITION SUR LE RAIL */
// Index du point juste avant une distance donnée (recherche dichotomique)
function findSegment(distance:number):number {
    let low = 0;
    let high = distances.length - 2;
    while( low < high ) {
        const middle = (low + high + 1) >> 1;
        if( distances[middle] <= distance ) low = middle;
        else high = middle - 1;
    }
    return low;
}
// Position et rotation à une distance donnée du départ (bornée au tracé)
export function getTrackPose(distance:number, position:Vector3, rotation:Quaternion):void {
    const d = Math.min(Math.max(distance, 0), trackLength);
    const i = findSegment(d);
    const span = distances[i + 1] - distances[i];
    const ratio = span > 0 ? (d - distances[i]) / span : 0;
    Vector3.LerpToRef(points[i], points[i + 1], ratio, position);
    Quaternion.SlerpToRef(rotations[i], rotations[i + 1], ratio, rotation);
}

/* ARRÊTS */
// Un arrêt par point de contrôle marqué STOP, dans l'ordre du tracé
export const stops = TRACK.flatMap((point, i) => point.STOP === undefined ? [] : [{
    name    : point.STOP,
    distance: distances[i * POINTS_PER_SEGMENT],
    position: point.P.clone(),
    exitSide: point.EXIT_SIDE ?? 1,
}]);

/* MATÉRIAUX */
// Blanc limbes au départ ; exportés pour être colorés au fil des couleurs récupérées
export const railMaterial = new StandardMaterial("rails.railMaterial", scene);
railMaterial.diffuseColor          = RAIL_COLOR.clone();
railMaterial.specularColor         = RAIL_COLOR.scale(.4);
railMaterial.maxSimultaneousLights = MAX_LIGHTS;
export const sleeperMaterial = new StandardMaterial("rails.sleeperMaterial", scene);
sleeperMaterial.diffuseColor          = SLEEPER_COLOR.clone();
sleeperMaterial.specularColor         = SLEEPER_COLOR.scale(.1);
sleeperMaterial.maxSimultaneousLights = MAX_LIGHTS;

/* RAILS */
// Profil carré, extrudé le long d'une copie du tracé décalée sur le côté (et un peu sous le dessus du rail)
const halfRail = RAIL_SIZE / 2;
const railShape = [
    new Vector3(-halfRail, -halfRail, 0),
    new Vector3(halfRail, -halfRail, 0),
    new Vector3(halfRail, halfRail, 0),
    new Vector3(-halfRail, halfRail, 0),
    new Vector3(-halfRail, -halfRail, 0),
];
for( const side of [-1, 1] ) {
    const path = points.map((point, i) => {
        const right = Vector3.Cross(ups[i], tangents[i]).normalize();
        return point.add(right.scale(side * GAUGE / 2)).subtract(ups[i].scale(halfRail));
    });
    const rail = MeshBuilder.ExtrudeShape(`rails.rail.${side}`, { shape:railShape, path, cap:Mesh.CAP_ALL }, scene);
    rail.material   = railMaterial;
    rail.parent     = railsRoot;
    rail.isPickable = false;
}

/* TRAVERSES */
// Modèle invisible, puis une instance tous les SLEEPER_SPACING, orientée comme le rail (pentes et looping compris)
const sleeperModel = MeshBuilder.CreateBox("rails.sleeperModel", { width:SLEEPER_WIDTH, height:SLEEPER_HEIGHT, depth:SLEEPER_DEPTH }, scene);
sleeperModel.material   = sleeperMaterial;
sleeperModel.parent     = railsRoot;
sleeperModel.isVisible  = false;
sleeperModel.isPickable = false;
const pose = { position:Vector3.Zero(), rotation:Quaternion.Identity() };
const sleeperCount = Math.floor(trackLength / SLEEPER_SPACING);
for( let i = 0; i <= sleeperCount; i++ ) {
    getTrackPose(i * SLEEPER_SPACING, pose.position, pose.rotation);
    const up = Vector3.Up().applyRotationQuaternion(pose.rotation);
    const sleeper = sleeperModel.createInstance(`rails.sleeper.${i}`);
    sleeper.position.copyFrom(pose.position.subtract(up.scale(RAIL_SIZE + SLEEPER_HEIGHT / 2)));
    sleeper.rotationQuaternion = pose.rotation.clone();
    sleeper.parent     = railsRoot;
    sleeper.isPickable = false;
}

/* PILIERS */
// Sous les tronçons en hauteur : un pilier du sol (couloir ou fond du puits) jusqu'aux traverses
const supportModel = MeshBuilder.CreateBox("rails.supportModel", { width:SUPPORT_SIZE, height:1, depth:SUPPORT_SIZE }, scene);
supportModel.material   = sleeperMaterial;
supportModel.parent     = railsRoot;
supportModel.isVisible  = false;
supportModel.isPickable = false;
// Sol sous un point du rail : couloir, fond du puits, ou rien (au-dessus d'un trou)
function getGroundUnder(point:Vector3):number | null {
    const inPit = point.z > PIT.Z_MIN && point.z < PIT.Z_MAX;
    if( point.y >= 0 ) return isOverHole(point.x, point.z) ? (inPit ? PIT.FLOOR_Y : null) : 0;
    if( point.y < -FLOOR_THICKNESS && inPit ) return PIT.FLOOR_Y;
    return null;
}
const supportCount = Math.floor(trackLength / SUPPORT_SPACING);
for( let i = 0; i <= supportCount; i++ ) {
    getTrackPose(i * SUPPORT_SPACING, pose.position, pose.rotation);
    // Pas de pilier dans le looping ni dans les fortes pentes
    const up = Vector3.Up().applyRotationQuaternion(pose.rotation);
    if( up.y < SUPPORT_UPRIGHT ) continue;
    const ground = getGroundUnder(pose.position);
    if( ground === null ) continue;
    const top    = pose.position.y - RAIL_SIZE - SLEEPER_HEIGHT;
    const height = top - ground;
    if( height < SUPPORT_MIN_GAP ) continue;
    const support = supportModel.createInstance(`rails.support.${i}`);
    support.position.set(pose.position.x, ground + height / 2, pose.position.z);
    support.scaling.y       = height;
    support.parent          = railsRoot;
    support.checkCollisions = true;
}
