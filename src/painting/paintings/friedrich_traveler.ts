import { Color3, type Mesh, MeshBuilder, Quaternion, TransformNode, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { ZONES } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { createPaintedRock } from "./painted_rock.ts";
import { createRandom, createZoneMaterial } from "./zone.ts";

/*
    Le voyageur du tableau de Friedrich, construit en code : vu de dos, face à la mer de nuages.
    Redingote vert sombre aux pans évasés, pantalon sombre, pied gauche posé sur un rocher, main droite
    sur sa canne, main gauche dans le dos, cheveux roux en bataille. Le vent agite les pans du manteau
    et les mèches ; il tourne lentement la tête.
    Il regarde vers +Z : le joueur arrive dans son dos.
 */

/* VARIABLES */
// Configurations
const {
    COAT, TROUSERS, SKIN, HAIR, CANE, LEG_LENGTH, LEG_RADIUS, TORSO_HEIGHT, TORSO_TOP, TORSO_BOTTOM,
    SKIRT_HEIGHT, SKIRT_BOTTOM, HEAD_SIZE, HAIR_TUFTS, STEP_ROCK, CANE_LENGTH, WIND_SPEED, COAT_SWAY, HAIR_SWAY, LOOK_SWAY
} = ZONES.FRIEDRICH.TRAVELER;
const random = createRandom(23);
// Temps écoulé
let time = 0;
// Hauteurs déduites
const WAIST_Y = LEG_LENGTH;
const SHOULDER_Y = WAIST_Y + TORSO_HEIGHT;

/* ROOT */
export const travelerRoot = new TransformNode("traveler.root", scene);

/* MATÉRIAUX */
const coatMaterial     = createZoneMaterial("traveler.coatMaterial", COAT);
const trousersMaterial = createZoneMaterial("traveler.trousersMaterial", TROUSERS);
const skinMaterial     = createZoneMaterial("traveler.skinMaterial", SKIN);
const hairMaterial     = createZoneMaterial("traveler.hairMaterial", HAIR);
const caneMaterial     = createZoneMaterial("traveler.caneMaterial", CANE);

/* OUTILS */
// Pièce rattachée à un parent, à une position locale
function part(mesh:Mesh, parent:TransformNode, position:Vector3, material = coatMaterial):Mesh {
    mesh.parent     = parent;
    mesh.position   = position;
    mesh.material   = material;
    mesh.isPickable = false;
    return mesh;
}
// Membre (cylindre) tendu d'un point à un autre, dans le repère du parent
function limb(name:string, parent:TransformNode, from:Vector3, to:Vector3, radius:number, material = coatMaterial):Mesh {
    const axis = to.subtract(from);
    const mesh = MeshBuilder.CreateCylinder(`traveler.${name}`, { height:axis.length(), diameter:radius * 2, tessellation:8 }, scene);
    part(mesh, parent, from.add(to).scaleInPlace(.5), material);
    // Le cylindre est vertical : on l'aligne sur l'axe
    const up = Vector3.Up();
    const direction = axis.normalize();
    const rotationAxis = Vector3.Cross(up, direction);
    const angle = Math.acos(Math.min(Math.max(Vector3.Dot(up, direction), -1), 1));
    if( rotationAxis.lengthSquared() > 1e-6 ) mesh.rotationQuaternion = Quaternion.RotationAxis(rotationAxis.normalize(), angle);
    return mesh;
}

/* JAMBES */
// Jambe droite tendue ; jambe gauche pliée, le pied sur un rocher
const { ROCK } = ZONES.FRIEDRICH;
const stepRock = createPaintedRock("traveler.stepRock", {
    radiusTop:STEP_ROCK.x, radiusBottom:STEP_ROCK.z, height:STEP_ROCK.y, sides:7, rings:2, jitter:ROCK.JITTER,
    dark:ROCK.DARK, light:ROCK.LIGHT, moss:ROCK.MOSS, strata:ROCK.STRATA, random,
});
part(stepRock, travelerRoot, new Vector3(-.12, STEP_ROCK.y, .2), createZoneMaterial("traveler.rockMaterial", Color3.White()));
const hipRight = new Vector3(.1, WAIST_Y, 0);
const hipLeft  = new Vector3(-.1, WAIST_Y, 0);
limb("leg.right", travelerRoot, hipRight, new Vector3(.12, .05, -.02), LEG_RADIUS, trousersMaterial);
const kneeLeft = new Vector3(-.13, WAIST_Y * .62, .2);
limb("thigh.left", travelerRoot, hipLeft, kneeLeft, LEG_RADIUS, trousersMaterial);
limb("shin.left", travelerRoot, kneeLeft, new Vector3(-.12, STEP_ROCK.y + .04, .22), LEG_RADIUS * .9, trousersMaterial);
// Bottes
for( const [x, y, z] of [[.12, .04, 0], [-.12, STEP_ROCK.y + .04, .25]] ) {
    const boot = MeshBuilder.CreateBox("traveler.boot", { width:.13, height:.08, depth:.26 }, scene);
    part(boot, travelerRoot, new Vector3(x, y, z), trousersMaterial);
}

/* REDINGOTE */
// Buste (cône tronqué) et pans évasés suspendus à la taille, qui bougent au vent
const torso = MeshBuilder.CreateCylinder("traveler.torso", { height:TORSO_HEIGHT, diameterTop:TORSO_TOP, diameterBottom:TORSO_BOTTOM, tessellation:10 }, scene);
part(torso, travelerRoot, new Vector3(0, WAIST_Y + TORSO_HEIGHT / 2, 0));
torso.scaling.z = .75; // Épaules plus larges que profondes
const skirtPivot = new TransformNode("traveler.skirtPivot", scene);
skirtPivot.parent   = travelerRoot;
skirtPivot.position = new Vector3(0, WAIST_Y + .08, 0);
const skirt = MeshBuilder.CreateCylinder("traveler.skirt", { height:SKIRT_HEIGHT, diameterTop:TORSO_BOTTOM, diameterBottom:SKIRT_BOTTOM, tessellation:10 }, scene);
part(skirt, skirtPivot, new Vector3(0, -SKIRT_HEIGHT / 2, 0));
skirt.scaling.z = .8;
// Épaules arrondies et col
for( const side of [-1, 1] ) {
    const shoulder = MeshBuilder.CreateSphere("traveler.shoulder", { diameter:.2, segments:6 }, scene);
    part(shoulder, travelerRoot, new Vector3(side * TORSO_TOP * .48, SHOULDER_Y - .05, 0));
}
const collar = MeshBuilder.CreateCylinder("traveler.collar", { height:.1, diameterTop:.16, diameterBottom:.24, tessellation:8 }, scene);
part(collar, travelerRoot, new Vector3(0, SHOULDER_Y + .03, 0));

/* BRAS */
// Bras droit vers la canne ; bras gauche plié, la main dans le dos
const shoulderRight = new Vector3(.24, SHOULDER_Y - .06, 0);
const handRight = new Vector3(.36, WAIST_Y + .02, .14);
limb("arm.right", travelerRoot, shoulderRight, handRight, .06);
part(MeshBuilder.CreateSphere("traveler.hand.right", { diameter:.09, segments:6 }, scene), travelerRoot, handRight, skinMaterial);
const shoulderLeft = new Vector3(-.24, SHOULDER_Y - .06, 0);
const elbowLeft = new Vector3(-.34, WAIST_Y + .25, -.08);
limb("arm.left", travelerRoot, shoulderLeft, elbowLeft, .06);
limb("forearm.left", travelerRoot, elbowLeft, new Vector3(-.08, WAIST_Y + .12, -.16), .055);
// Canne, de la main droite au rocher
limb("cane", travelerRoot, handRight.add(new Vector3(0, .08, 0)), handRight.add(new Vector3(.12, -CANE_LENGTH + .08, .25)), .018, caneMaterial);

/* TÊTE */
// Tête et mèches rousses, chacune sur son propre pivot pour flotter au vent
const neck = new TransformNode("traveler.neck", scene);
neck.parent   = travelerRoot;
neck.position = new Vector3(0, SHOULDER_Y + .06, 0);
part(MeshBuilder.CreateSphere("traveler.head", { diameter:HEAD_SIZE, segments:8 }, scene), neck, new Vector3(0, HEAD_SIZE * .55, 0), skinMaterial);
// Masse de cheveux sur l'arrière et le dessus du crâne (le joueur le voit de dos)
const hairMass = MeshBuilder.CreateSphere("traveler.hair", { diameter:HEAD_SIZE * 1.08, segments:8 }, scene);
part(hairMass, neck, new Vector3(0, HEAD_SIZE * .62, -HEAD_SIZE * .1), hairMaterial);
hairMass.scaling.set(1, .9, .95);
const tufts = Array.from({ length:HAIR_TUFTS }, (_, i) => {
    const pivot = new TransformNode(`traveler.tuft.${i}`, scene);
    pivot.parent = neck;
    // Surtout sur le dessus et l'arrière du crâne (côté -Z, que voit le joueur)
    const angle = (i / HAIR_TUFTS) * Math.PI * 2;
    pivot.position = new Vector3(Math.cos(angle) * HEAD_SIZE * .3, HEAD_SIZE * (.75 + random() * .2), -Math.abs(Math.sin(angle)) * HEAD_SIZE * .25);
    const tuft = MeshBuilder.CreateSphere(`traveler.tuft.${i}.mesh`, { diameter:HEAD_SIZE * .55, segments:5 }, scene);
    part(tuft, pivot, new Vector3(0, 0, 0), hairMaterial);
    tuft.scaling.set(.9, .6, 1.2);
    return { pivot, phase:random() * Math.PI * 2 };
});

/* COLLISION */
// Une boîte invisible : on ne traverse pas le voyageur
const hitbox = MeshBuilder.CreateBox("traveler.hitbox", { width:.7, height:SHOULDER_Y + HEAD_SIZE, depth:.6 }, scene);
hitbox.parent          = travelerRoot;
hitbox.position.y      = (SHOULDER_Y + HEAD_SIZE) / 2;
hitbox.isVisible       = false;
hitbox.isPickable      = false;
hitbox.checkCollisions = true;

/* MISE À JOUR */
// Le vent souffle de côté : les pans et les mèches ondulent, la tête se tourne doucement
hooksRenderLoop.set('traveler.wind', (dt:number) => {
    if( !travelerRoot.isEnabled() ) return;
    time += dt;
    const gust = Math.sin(time * WIND_SPEED) * .6 + Math.sin(time * WIND_SPEED * 2.7) * .4;
    skirtPivot.rotation.x = -COAT_SWAY * (.6 + gust * .5);
    skirtPivot.rotation.z = COAT_SWAY * gust;
    for( const { pivot, phase } of tufts ) {
        pivot.rotation.z = HAIR_SWAY * Math.sin(time * WIND_SPEED * 3 + phase) * (.5 + gust * .5);
        pivot.rotation.x = HAIR_SWAY * .5 * Math.sin(time * WIND_SPEED * 2.2 + phase);
    }
    neck.rotation.y = LOOK_SWAY * Math.sin(time * .25);
});
