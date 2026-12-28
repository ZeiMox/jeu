import { type AbstractMesh, Mesh, MeshBuilder, Quaternion, Scalar, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { PLAYER, PLAYER_BODY, WEAPON } from "./config.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";

//réglages corps et animation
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
const DOWN = new Vector3(0, -1, 0);
const motion = { forward:0, side:0, airborne:false }; //etat du mouvement
let holding = false;
let phase    = 0;
let walk     = 0;
let air      = 0;
let time     = 0;

//base du corp
export const figureRoot = new TransformNode("player.figure", scene);

//un matériau par partie du corp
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

//on fait les articulations, membre et boule
function joint(name:string, parent:TransformNode, position:Vector3):TransformNode {
    const node = new TransformNode(name, scene);
    node.parent = parent;
    node.position.copyFrom(position);
    return node;
}
function limb(name:string, parent:TransformNode, length:number, top:number, bottom:number, material:StandardMaterial):Mesh {
    const mesh = MeshBuilder.CreateCylinder(name, {
        height:length, diameterTop:top * 2, diameterBottom:bottom * 2, tessellation:TESSELLATION
    }, scene);
    mesh.parent     = parent;
    mesh.position.y = -length / 2;
    mesh.material   = material;
    return mesh;
}
function ball(name:string, parent:TransformNode, size:Vector3, position:Vector3, material:StandardMaterial):Mesh {
    const mesh = MeshBuilder.CreateSphere(name, { segments:TESSELLATION, diameter:1 }, scene);
    mesh.parent = parent;
    mesh.scaling.copyFrom(size);
    mesh.position.copyFrom(position);
    mesh.material = material;
    return mesh;
}

//bassin, torse, cou et tête
ball("player.pelvis", figureRoot, PELVIS_SIZE, new Vector3(0, HIP_Y + PELVIS_SIZE.y / 4, 0), torsoMaterial);
const spine = joint("player.spine", figureRoot, new Vector3(0, SPINE_Y, 0));
const torso = MeshBuilder.CreateCylinder("player.torso", {
    height:TORSO_HEIGHT, diameterTop:CHEST_WIDTH, diameterBottom:WAIST_WIDTH, tessellation:TESSELLATION
}, scene);
torso.parent     = spine;
torso.position.y = TORSO_HEIGHT / 2;
torso.scaling.z  = TORSO_DEPTH;
torso.material   = torsoMaterial;
ball("player.chest", spine, new Vector3(CHEST_WIDTH, CHEST_WIDTH * .45, CHEST_WIDTH * TORSO_DEPTH),
    new Vector3(0, TORSO_HEIGHT, 0), torsoMaterial);
const neck = MeshBuilder.CreateCylinder("player.neck", { height:NECK_LENGTH, diameter:NECK_RADIUS * 2, tessellation:TESSELLATION }, scene);
neck.parent     = spine;
neck.position.y = TORSO_HEIGHT + NECK_LENGTH / 2;
neck.material   = headMaterial;
ball("player.head", spine, new Vector3(HEAD_RADIUS * 2, HEAD_RADIUS * 2 * HEAD_STRETCH, HEAD_RADIUS * 2.1),
    new Vector3(0, HEAD_Y - SPINE_Y, 0), headMaterial);

    //on fait le bras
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

//on fait les jambes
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
//on assemble bras et jambes
const arms = [createArm(-1), createArm(1)];
const legs = [createLeg(-1), createLeg(1)];
const figureMeshes:AbstractMesh[] = figureRoot.getChildMeshes();
for( const mesh of figureMeshes ) mesh.isPickable = false;

//position du bras droit
const gripTarget = HAND_POSITION.add(GRIP_OFFSET);
const holdDirection = gripTarget.subtract(new Vector3(SHOULDER_X, SHOULDER_Y, 0)).normalize();
const holdRotation  = Quaternion.Identity();
Quaternion.FromUnitVectorsToRef(DOWN, holdDirection, holdRotation);
const swingRotation = Quaternion.Identity();

//anime le corp pour chaque image
function animateFigure(dt:number):void {
    time += dt;
    const speed = Math.hypot(motion.forward, motion.side);
    const blend = Math.min(BLEND_SPEED * dt, 1);
    walk = Scalar.Lerp(walk, motion.airborne ? 0 : Math.min(speed / MOVE_SPEED, 1), blend);
    air  = Scalar.Lerp(air,  motion.airborne ? 1 : 0, blend);
    const direction = motion.forward < -.1 ? -1 : 1;
    phase += speed * STRIDE * dt * direction;
    const stride = Math.sin(phase);
    const breath = Math.sin(time * BREATH_SPEED) * BREATH * (1 - walk);

    figureRoot.position.y = Math.abs(Math.cos(phase)) * BOB * walk;
    spine.rotation.x = LEAN * walk * direction + breath;
    spine.scaling.y  = 1 + breath;

    legs.forEach((leg, i) => {
        const swing = (i === 0 ? stride : -stride);
        leg.hip.rotation.x  = -swing * LEG_SWING * walk + AIR_THIGH * air * (i === 0 ? 1 : .6);
        leg.knee.rotation.x = Math.max(0, Math.cos(phase + (i === 0 ? 0 : Math.PI))) * KNEE_BEND * walk
                            + AIR_KNEE * air * (i === 0 ? 1 : .7);
    });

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

    for( const material of MATERIALS ) material.diffuseColor.scaleToRef(GLOW, material.emissiveColor);
}

hooksRenderLoop.set('playerBody.animate', animateFigure);

export function setFigureMotion(forward:number, side:number, airborne:boolean):void {
    motion.forward  = forward;
    motion.side     = side;
    motion.airborne = airborne;
}

//fonction pour les autres fichiers pour controler le corps
export function setFigureHolding(value:boolean):void {
    holding = value;
}
export function setFigureAlpha(alpha:number):void {
    for( const mesh of figureMeshes ) mesh.visibility = alpha;
}
export function setFigureVisible(visible:boolean):void {
    for( const mesh of figureMeshes ) mesh.isVisible = visible;
}
