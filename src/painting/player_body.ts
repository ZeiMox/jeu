import { type AbstractMesh, Mesh, MeshBuilder, Quaternion, Scalar, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { PLAYER, PLAYER_BODY, WEAPON } from "./config.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";

/*
    Silhouette du personnage : une forme humaine très fine, sans visage ni sexe, d'un blanc immaculé.
    Articulée (épaules, coudes, hanches, genoux) et animée en code : marche, saut, respiration au repos,
    bras droit tendu vers la crosse du pistolet quand il est tenu.
    Chaque partie a son matériau (jambes, buste, bras, mains, tête) : les tableaux les colorent comme le wagon
    (game/color_progress.ts). player.ts rattache figureRoot au joueur et lui transmet ses mouvements.
 */

/* VARIABLES */
// Configurations
const {
    HEAD_RADIUS, HEAD_STRETCH, HEAD_Y, NECK_RADIUS, NECK_LENGTH,
    CHEST_WIDTH, WAIST_WIDTH, TORSO_HEIGHT, TORSO_DEPTH, SPINE_Y, PELVIS_SIZE,
    SHOULDER_X, SHOULDER_Y, UPPER_ARM, FOREARM, ARM_RADIUS, WRIST_RADIUS, HAND_SIZE,
    HIP_X, HIP_Y, THIGH, SHIN, THIGH_RADIUS, ANKLE_RADIUS, FOOT_SIZE, TESSELLATION,
    COLOR, GLOW,
    STRIDE, LEG_SWING, KNEE_BEND, ARM_SWING, ELBOW_BEND, BOB, LEAN, BLEND_SPEED,
    AIR_THIGH, AIR_KNEE, AIR_ARMS, BREATH_SPEED, BREATH, GRIP_OFFSET
} = PLAYER_BODY;
const { MOVE_SPEED } = PLAYER;
const { HAND_POSITION } = WEAPON;
// Membres modélisés le long de -Y (pendants)
const DOWN = new Vector3(0, -1, 0);
// État transmis par player.ts
const motion = { forward:0, side:0, airborne:false };
let holding = false;
// Animation
let phase    = 0; // Phase du pas
let walk     = 0; // Part de la pose de marche (0 à 1)
let air      = 0; // Part de la pose de saut (0 à 1)
let time     = 0;

/* ROOT */
// Position = pieds du personnage ; rattaché au joueur par player.ts
export const figureRoot = new TransformNode("player.figure", scene);

/* MATÉRIAUX */
// Un matériau par partie, blanc immaculé au départ
function createMaterial(name:string):StandardMaterial {
    const material = new StandardMaterial(name, scene);
    material.diffuseColor  = COLOR.clone();
    material.emissiveColor = COLOR.scale(GLOW);
    material.specularColor.setAll(.05);
    return material;
}
export const legsMaterial  = createMaterial("player.legs");
export const torsoMaterial = createMaterial("player.torso");
export const armsMaterial  = createMaterial("player.arms");
export const handsMaterial = createMaterial("player.hands");
export const headMaterial  = createMaterial("player.head");
const MATERIALS = [legsMaterial, torsoMaterial, armsMaterial, handsMaterial, headMaterial];

/* OUTILS */
// Articulation : nœud vide placé dans son parent
function joint(name:string, parent:TransformNode, position:Vector3):TransformNode {
    const node = new TransformNode(name, scene);
    node.parent = parent;
    node.position.copyFrom(position);
    return node;
}
// Segment de membre : cylindre effilé qui pend sous son articulation
function limb(name:string, parent:TransformNode, length:number, top:number, bottom:number, material:StandardMaterial):Mesh {
    const mesh = MeshBuilder.CreateCylinder(name, {
        height:length, diameterTop:top * 2, diameterBottom:bottom * 2, tessellation:TESSELLATION
    }, scene);
    mesh.parent     = parent;
    mesh.position.y = -length / 2;
    mesh.material   = material;
    return mesh;
}
// Boule (articulations arrondies, tête, mains, bassin)
function ball(name:string, parent:TransformNode, size:Vector3, position:Vector3, material:StandardMaterial):Mesh {
    const mesh = MeshBuilder.CreateSphere(name, { segments:TESSELLATION, diameter:1 }, scene);
    mesh.parent = parent;
    mesh.scaling.copyFrom(size);
    mesh.position.copyFrom(position);
    mesh.material = material;
    return mesh;
}

/* GÉNÉRATION */
// Bassin, à hauteur des hanches
ball("player.pelvis", figureRoot, PELVIS_SIZE, new Vector3(0, HIP_Y + PELVIS_SIZE.y / 4, 0), torsoMaterial);
// Buste : pivote à sa base (inclinaison, respiration)
const spine = joint("player.spine", figureRoot, new Vector3(0, SPINE_Y, 0));
const torso = MeshBuilder.CreateCylinder("player.torso", {
    height:TORSO_HEIGHT, diameterTop:CHEST_WIDTH, diameterBottom:WAIST_WIDTH, tessellation:TESSELLATION
}, scene);
torso.parent     = spine;
torso.position.y = TORSO_HEIGHT / 2;
torso.scaling.z  = TORSO_DEPTH;
torso.material   = torsoMaterial;
// Épaules arrondies en haut du buste
ball("player.chest", spine, new Vector3(CHEST_WIDTH, CHEST_WIDTH * .45, CHEST_WIDTH * TORSO_DEPTH),
    new Vector3(0, TORSO_HEIGHT, 0), torsoMaterial);
// Cou et tête ovale, sans visage
const neck = MeshBuilder.CreateCylinder("player.neck", { height:NECK_LENGTH, diameter:NECK_RADIUS * 2, tessellation:TESSELLATION }, scene);
neck.parent     = spine;
neck.position.y = TORSO_HEIGHT + NECK_LENGTH / 2;
neck.material   = headMaterial;
ball("player.head", spine, new Vector3(HEAD_RADIUS * 2, HEAD_RADIUS * 2 * HEAD_STRETCH, HEAD_RADIUS * 2.1),
    new Vector3(0, HEAD_Y - SPINE_Y, 0), headMaterial);

// Un bras : épaule → coude → main
type Arm = { shoulder:TransformNode; elbow:TransformNode };
function createArm(side:number):Arm {
    const name = side > 0 ? "right" : "left";
    const shoulder = joint(`player.${name}Shoulder`, spine, new Vector3(side * SHOULDER_X, SHOULDER_Y - SPINE_Y, 0));
    shoulder.rotationQuaternion = Quaternion.Identity();
    limb(`player.${name}UpperArm`, shoulder, UPPER_ARM, ARM_RADIUS, ARM_RADIUS * .8, armsMaterial);
    const elbow = joint(`player.${name}Elbow`, shoulder, new Vector3(0, -UPPER_ARM, 0));
    limb(`player.${name}Forearm`, elbow, FOREARM, ARM_RADIUS * .8, WRIST_RADIUS, armsMaterial);
    ball(`player.${name}Hand`, elbow, HAND_SIZE, new Vector3(0, -FOREARM - HAND_SIZE.y / 2, 0), handsMaterial);
    return { shoulder, elbow };
}
// Une jambe : hanche → genou → pied
type Leg = { hip:TransformNode; knee:TransformNode };
function createLeg(side:number):Leg {
    const name = side > 0 ? "right" : "left";
    const hip = joint(`player.${name}Hip`, figureRoot, new Vector3(side * HIP_X, HIP_Y, 0));
    limb(`player.${name}Thigh`, hip, THIGH, THIGH_RADIUS, THIGH_RADIUS * .7, legsMaterial);
    const knee = joint(`player.${name}Knee`, hip, new Vector3(0, -THIGH, 0));
    limb(`player.${name}Shin`, knee, SHIN, THIGH_RADIUS * .7, ANKLE_RADIUS, legsMaterial);
    ball(`player.${name}Foot`, knee, FOOT_SIZE, new Vector3(0, -SHIN - FOOT_SIZE.y / 4, FOOT_SIZE.z / 3), legsMaterial);
    return { hip, knee };
}
const arms = [createArm(-1), createArm(1)];
const legs = [createLeg(-1), createLeg(1)];
// Toutes les meshes de la silhouette : décor non cliquable (les tirs et les rayons la traversent)
const figureMeshes:AbstractMesh[] = figureRoot.getChildMeshes();
for( const mesh of figureMeshes ) mesh.isPickable = false;

/* POSE DU PISTOLET */
// Direction de l'épaule droite vers la crosse, dans le repère de la silhouette : bras tendu
const gripTarget = HAND_POSITION.add(GRIP_OFFSET);
const holdDirection = gripTarget.subtract(new Vector3(SHOULDER_X, SHOULDER_Y, 0)).normalize();
const holdRotation  = Quaternion.Identity();
Quaternion.FromUnitVectorsToRef(DOWN, holdDirection, holdRotation);
// Rotations réutilisées
const swingRotation = Quaternion.Identity();

/* ANIMATION */
// Pose de la frame : mélange repos / marche / saut
function animateFigure(dt:number):void {
    time += dt;
    // Parts des poses, qui glissent doucement vers leur cible
    const speed = Math.hypot(motion.forward, motion.side);
    const blend = Math.min(BLEND_SPEED * dt, 1);
    walk = Scalar.Lerp(walk, motion.airborne ? 0 : Math.min(speed / MOVE_SPEED, 1), blend);
    air  = Scalar.Lerp(air,  motion.airborne ? 1 : 0, blend);
    // Le pas avance avec la distance parcourue ; à reculons, il tourne à l'envers
    const direction = motion.forward < -.1 ? -1 : 1;
    phase += speed * STRIDE * dt * direction;
    const stride = Math.sin(phase);
    const breath = Math.sin(time * BREATH_SPEED) * BREATH * (1 - walk);

    // Corps : rebond à chaque pas, buste penché dans le sens de la marche, respiration au repos
    figureRoot.position.y = Math.abs(Math.cos(phase)) * BOB * walk;
    spine.rotation.x = LEAN * walk * direction + breath;
    spine.scaling.y  = 1 + breath;

    // Jambes en opposition ; le genou se plie quand la jambe revient vers l'avant
    legs.forEach((leg, i) => {
        const swing = (i === 0 ? stride : -stride);
        leg.hip.rotation.x  = -swing * LEG_SWING * walk + AIR_THIGH * air * (i === 0 ? 1 : .6);
        leg.knee.rotation.x = Math.max(0, Math.cos(phase + (i === 0 ? 0 : Math.PI))) * KNEE_BEND * walk
                            + AIR_KNEE * air * (i === 0 ? 1 : .7);
    });

    // Bras opposés aux jambes, écartés en l'air ; le bras droit tient le pistolet
    arms.forEach((arm, i) => {
        const side = i === 0 ? -1 : 1;
        if( side > 0 && holding ) {
            arm.shoulder.rotationQuaternion!.copyFrom(holdRotation);
            arm.elbow.rotation.x = 0;
            return;
        }
        const swing = (i === 0 ? -stride : stride) * ARM_SWING * walk;
        Quaternion.RotationYawPitchRollToRef(0, swing, side * (AIR_ARMS * air + .04 + breath), swingRotation);
        arm.shoulder.rotationQuaternion!.copyFrom(swingRotation);
        arm.elbow.rotation.x = -ELBOW_BEND * (walk + air) - .1;
    });

    // Matériaux : la lueur suit la couleur (blanc éclatant, puis couleur des tableaux)
    for( const material of MATERIALS ) material.diffuseColor.scaleToRef(GLOW, material.emissiveColor);
}

/* HOOKS */
// Animation à chaque frame
hooksRenderLoop.set('playerBody.animate', animateFigure);

/* CONTRÔLES */
// Mouvement du joueur, en unités par seconde dans son repère (avant / côté), et en l'air ou non
export function setFigureMotion(forward:number, side:number, airborne:boolean):void {
    motion.forward  = forward;
    motion.side     = side;
    motion.airborne = airborne;
}
// Le bras droit tient le pistolet
export function setFigureHolding(value:boolean):void {
    holding = value;
}
// Opacité (caméra trop proche) et visibilité (plan cinématique)
export function setFigureAlpha(alpha:number):void {
    for( const mesh of figureMeshes ) mesh.visibility = alpha;
}
export function setFigureVisible(visible:boolean):void {
    for( const mesh of figureMeshes ) mesh.isVisible = visible;
}
