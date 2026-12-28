import {
    type AbstractMesh, Color3, Color4, type Mesh, MeshBuilder, ParticleSystem, Ray, StandardMaterial, TransformNode, Vector3
} from "@babylonjs/core";
import { scene } from "./base.ts";
import { WEAPON, type WeaponMode } from "./config.ts";
import { type Keys, hooksKeyboard } from "./controls/keyboard.ts";
import { hooksMouseClick, hooksMouseWheel } from "./controls/mouse.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";
import { arePlayerControlsEnabled, playerCamera, playerRoot } from "./player.ts";
import { setFigureHolding } from "./player_body.ts";
import { particlesTexture } from "./particles.ts";
import { setCrosshair, setShotModes } from "./hud.ts";

// mode du tir et couleur
export type Shot = { mode:string, color:Color3 };
type Projectile = { mesh:Mesh; velocity:Vector3; age:number; shot:Shot; sky:boolean; homing:boolean };


//réglages du pistolet
const {
    BODY_SIZE, BARREL_LENGTH, BARREL_RADIUS, TANK_RADIUS, GRIP_SIZE, BODY_COLOR, DEFAULT_PAINT, PAINT_GLOW,
    HAND_POSITION, FIRE_DELAY, SPEED, GRAVITY, AIM_RANGE, PROJECTILE_SIZE, PROJECTILE_LIFE, MAX_PROJECTILES,
    SPLASH_COUNT, SPLASH_CAPACITY, SPLASH_SIZE_MIN, SPLASH_SIZE_MAX, SPLASH_LIFE_MIN, SPLASH_LIFE_MAX,
    SPLASH_POWER_MIN, SPLASH_POWER_MAX, SPLASH_GRAVITY, PALETTE, SKY_SHOT_TIME, HOMING_CONE, HOMING_TURN, HOMING_RANGE
} = WEAPON;
const DEFAULT_MODE = "color";
export const weaponHits:Map<string, (mesh:AbstractMesh, point:Vector3, shot:Shot) => void> = new Map(); //fonction de quand un tir touche
export const weaponSkyHits:Map<string, (direction:Vector3, shot:Shot) => void> = new Map();
export const weaponTargets:Map<string, () => Vector3[]> = new Map(); //tir à tête chercheuse 
let equipped = false;
let fired = false;
let cooldown = 0;
const projectiles:Projectile[] = [];
const paint = DEFAULT_PAINT.clone();
let modes:WeaponMode[] | null = null;
let modeIndex    = 0;
let paletteIndex = 0;

//base du pistolet
export const weaponRoot = new TransformNode("weapon.root", scene);

//materieux et peinture
const bodyMaterial = new StandardMaterial("weapon.bodyMaterial", scene);
bodyMaterial.diffuseColor  = BODY_COLOR;
bodyMaterial.specularColor = BODY_COLOR;
const paintMaterial = new StandardMaterial("weapon.paintMaterial", scene);
paintMaterial.diffuseColor  = paint;
paintMaterial.emissiveColor = paint.scale(PAINT_GLOW);
paintMaterial.specularColor = Color3.Black();

//on créer le pistolet
const body = MeshBuilder.CreateBox("weapon.body", { width:BODY_SIZE.x, height:BODY_SIZE.y, depth:BODY_SIZE.z }, scene);
const barrel = MeshBuilder.CreateCylinder("weapon.barrel", { height:BARREL_LENGTH, diameter:BARREL_RADIUS * 2, tessellation:10 }, scene);
barrel.rotation.x = Math.PI / 2;
barrel.position.z = (BODY_SIZE.z + BARREL_LENGTH) / 2;
const grip = MeshBuilder.CreateBox("weapon.grip", { width:GRIP_SIZE.x, height:GRIP_SIZE.y, depth:GRIP_SIZE.z }, scene);
grip.position.set(0, -(BODY_SIZE.y + GRIP_SIZE.y) / 2, -BODY_SIZE.z / 4);
const tank = MeshBuilder.CreateSphere("weapon.tank", { diameter:TANK_RADIUS * 2, segments:10 }, scene);
tank.position.y = BODY_SIZE.y / 2 + TANK_RADIUS * .6;
tank.material = paintMaterial;
for( const part of [body, barrel, grip] ) part.material = bodyMaterial;
for( const part of [body, barrel, grip, tank] ) {
    part.parent     = weaponRoot;
    part.isPickable = false;
}
const muzzle = new TransformNode("weapon.muzzle", scene);
muzzle.parent     = weaponRoot;
muzzle.position.z = BODY_SIZE.z / 2 + BARREL_LENGTH;

//éclaboussures de la peinture 
const splashEmitter = Vector3.Zero();
const splash = new ParticleSystem("weapon.splash", SPLASH_CAPACITY, scene);
splash.particleTexture = particlesTexture;
splash.emitter         = splashEmitter;
splash.emitRate        = 0;
splash.minSize         = SPLASH_SIZE_MIN;
splash.maxSize         = SPLASH_SIZE_MAX;
splash.minLifeTime     = SPLASH_LIFE_MIN;
splash.maxLifeTime     = SPLASH_LIFE_MAX;
splash.minEmitPower    = SPLASH_POWER_MIN;
splash.maxEmitPower    = SPLASH_POWER_MAX;
splash.direction1      = new Vector3(-1, .2, -1);
splash.direction2      = new Vector3(1, 1.5, 1);
splash.gravity         = SPLASH_GRAVITY;
splash.blendMode       = ParticleSystem.BLENDMODE_STANDARD;
splash.start();

//on choisi les objets que les tirs touchent
function isTarget(mesh:AbstractMesh):boolean {
    return mesh.isPickable && mesh.isVisible && mesh.isEnabled() && !mesh.name.startsWith("weapon.");
}

//éclaboussure sur l'endroit touché
function splashAt(point:Vector3, color:Color3):void {
    splashEmitter.copyFrom(point);
    splash.color1    = new Color4(color.r, color.g, color.b, 1);
    splash.color2    = new Color4(color.r * .8, color.g * .8, color.b * .8, 1);
    splash.colorDead = new Color4(color.r, color.g, color.b, 0);
    splash.manualEmitCount = SPLASH_COUNT;
}
//affiche et change le mode de couleurs
function getModeColor(index:number):Color3 {
    return modes?.[index].COLOR ?? PALETTE[paletteIndex % PALETTE.length];
}
function showModes():void {
    setShotModes(modes
        ? modes.map(({ LABEL }, i) => ({ key:String(i + 1), label:LABEL, color:getModeColor(i) }))
        : null, modeIndex);
}
function selectMode(index:number):void {
    if( !modes || index === modeIndex ) return;
    modeIndex = index;
    showModes();
}
function readModeKeys(keys:Keys):void {
    if( !modes || !equipped ) return;
    modes.forEach((_, i) => {
        if( keys[`Digit${i + 1}`] || keys[`Numpad${i + 1}`] ) selectMode(i);
    });
}
function scrollMode(direction:number):void {
    if( !modes || !equipped ) return;
    selectMode((modeIndex + direction + modes.length) % modes.length);
}

//on tire vers le centre de l'ecran
function fire():void {
    if( !equipped || cooldown > 0 || !arePlayerControlsEnabled() ) return;
    if( document.pointerLockElement !== scene.getEngine().getRenderingCanvas() ) return;
    cooldown = FIRE_DELAY;
    fired    = true;
    const aim = playerCamera.getForwardRay(AIM_RANGE, playerCamera.getWorldMatrix(), playerCamera.globalPosition);
    const hit = scene.pickWithRay(aim, isTarget);
    const sky = !(hit?.hit && hit.pickedPoint);
    const target = sky ? aim.origin.add(aim.direction.scale(AIM_RANGE)) : hit!.pickedPoint!;
    const mode = modes?.[modeIndex] ?? null; //le mode de couleur tiré
    const shot:Shot = mode
        ? { mode:mode.NAME, color:getModeColor(modeIndex).clone() }
        : { mode:DEFAULT_MODE, color:paint.clone() };
    const homing = mode?.HOMING ?? false;
    if( mode && mode.COLOR === null ) {
        paletteIndex++;
        showModes();
    }
    const start = muzzle.getAbsolutePosition().clone(); //on fait la boule de peinture
    const mesh = MeshBuilder.CreateSphere("weapon.projectile", { diameter:PROJECTILE_SIZE, segments:6 }, scene);
    mesh.position.copyFrom(start);
    const material = paintMaterial.clone("weapon.projectileMaterial");
    material.diffuseColor  = shot.color.clone();
    material.emissiveColor = shot.color.scale(PAINT_GLOW);
    mesh.material   = material;
    mesh.isPickable = false;
    const toTarget = target.subtract(start);
    const velocity = toTarget.normalizeToNew().scale(SPEED);
    if( !sky && !homing ) velocity.y += GRAVITY * toTarget.length() / SPEED / 2;
    projectiles.push({ mesh, velocity, age:0, shot, sky:sky && !homing, homing });
    if( projectiles.length > MAX_PROJECTILES ) removeProjectile(0);
}

//supprime une boule de peinture
function removeProjectile(index:number):void {
    const [projectile] = projectiles.splice(index, 1);
    projectile.mesh.material?.dispose();
    projectile.mesh.dispose();
}

//on dirige la boule vers la cible la plus proche
const toCandidate = Vector3.Zero();
function steer(projectile:Projectile, dt:number):void {
    const position = projectile.mesh.position;
    const heading  = projectile.velocity.normalizeToNew();
    let best:Vector3 | null = null;
    let bestAngle = HOMING_CONE;
    for( const getTargets of weaponTargets.values() ) {
        for( const target of getTargets() ) {
            target.subtractToRef(position, toCandidate);
            const distance = toCandidate.length();
            if( distance < 1e-3 || distance > HOMING_RANGE ) continue;
            const angle = Math.acos(Math.min(Vector3.Dot(heading, toCandidate) / distance, 1));
            if( angle < bestAngle ) {
                bestAngle = angle;
                best = target;
            }
        }
    }
    if( !best ) return;
    const wanted = best.subtract(position).normalize();
    const t = Math.min(HOMING_TURN * dt / Math.max(bestAngle, 1e-3), 1);
    Vector3.LerpToRef(heading, wanted, t, heading);
    heading.normalize().scaleToRef(SPEED, projectile.velocity);
}

//déplace les tirs et vérifie qu'ils touchent
const flightRay = new Ray(Vector3.Zero(), Vector3.Forward(), 1);
function updateProjectiles(dt:number):void {
    cooldown = Math.max(cooldown - dt, 0);
    for( let i = projectiles.length - 1; i >= 0; i-- ) {
        const projectile = projectiles[i];
        projectile.age += dt;
        if( projectile.sky && projectile.age > SKY_SHOT_TIME ) {
            const direction = projectile.velocity.normalizeToNew();
            weaponSkyHits.forEach(callback => callback(direction, projectile.shot));
            removeProjectile(i);
            continue;
        }
        if( projectile.homing ) steer(projectile, dt);
        else if( !projectile.sky ) projectile.velocity.y -= GRAVITY * dt;
        const step = projectile.velocity.scale(dt);
        flightRay.origin.copyFrom(projectile.mesh.position);
        flightRay.length = step.length();
        step.normalizeToRef(flightRay.direction);
        const hit = scene.pickWithRay(flightRay, isTarget);
        if( hit?.hit && hit.pickedMesh && hit.pickedPoint ) {
            splashAt(hit.pickedPoint, projectile.shot.color);
            weaponHits.forEach(callback => callback(hit.pickedMesh!, hit.pickedPoint!, projectile.shot));
            removeProjectile(i);
        }
        else if( projectile.age > PROJECTILE_LIFE ) removeProjectile(i);
        else projectile.mesh.position.addInPlace(step);
    }
}

//on branche tout sur la souris et clavier
hooksMouseClick.set('weapon.fire', fire);
hooksRenderLoop.set('weapon.projectiles', updateProjectiles);
hooksKeyboard.set('weapon.modes', readModeKeys);
hooksMouseWheel.set('weapon.modes', scrollMode);

export function equipWeapon():void {
    equipped = true;
    weaponRoot.parent = playerRoot;
    weaponRoot.position.copyFrom(HAND_POSITION);
    weaponRoot.rotation.setAll(0);
    setFigureHolding(true);
    setCrosshair(true);
    showModes();
}
export function setWeaponModes(list:WeaponMode[] | null):void {
    modes = list && list.length > 0 ? list : null;
    modeIndex = 0;
    if( equipped ) showModes();
}
export function isWeaponEquipped():boolean {
    return equipped;
}
export function hasFiredWeapon():boolean {
    return fired;
}
export function setWeaponPaint(color:Color3):void {
    paint.copyFrom(color);
    paintMaterial.diffuseColor.copyFrom(color);
    paintMaterial.emissiveColor.copyFrom(color.scale(PAINT_GLOW));
}
