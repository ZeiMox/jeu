import {
    type AbstractMesh, Color3, Color4, type Mesh, MeshBuilder, ParticleSystem, Ray, StandardMaterial, TransformNode, Vector3
} from "@babylonjs/core";
import { scene } from "./base.ts";
import { WEAPON } from "./config.ts";
import { hooksMouseClick } from "./controls/mouse.ts";
import { hooksRenderLoop } from "./controls/refresh.ts";
import { arePlayerControlsEnabled, playerCamera, playerRoot } from "./player.ts";
import { particlesTexture } from "./particles.ts";
import { setCrosshair } from "./hud.ts";

/*
    Pistolet à peinture : trouvé dans le tableau 1, il se tient ensuite dans la main du joueur.
    Clic gauche (souris capturée) : une boule de peinture part vers le centre de l'écran, retombe un peu,
    et éclabousse ce qu'elle touche. Il tire la dernière couleur obtenue.
    Les impacts sont transmis aux hooks weaponHits (fenêtres de Van Gogh, démons de Martin…).
 */

/* TYPES */
type Projectile = { mesh:Mesh; velocity:Vector3; age:number };

/* VARIABLES */
// Configurations
const {
    BODY_SIZE, BARREL_LENGTH, BARREL_RADIUS, TANK_RADIUS, GRIP_SIZE, BODY_COLOR, DEFAULT_PAINT, PAINT_GLOW,
    HAND_POSITION, FIRE_DELAY, SPEED, GRAVITY, AIM_RANGE, PROJECTILE_SIZE, PROJECTILE_LIFE, MAX_PROJECTILES,
    SPLASH_COUNT, SPLASH_CAPACITY, SPLASH_SIZE_MIN, SPLASH_SIZE_MAX, SPLASH_LIFE_MIN, SPLASH_LIFE_MAX,
    SPLASH_POWER_MIN, SPLASH_POWER_MAX, SPLASH_GRAVITY
} = WEAPON;
// Hooks appelés à chaque impact, clé 'element.action' : mesh touchée et point d'impact
export const weaponHits:Map<string, (mesh:AbstractMesh, point:Vector3) => void> = new Map();
// États
let equipped = false;
// Premier tir effectué
let fired = false;
let cooldown = 0;
const projectiles:Projectile[] = [];
const paint = DEFAULT_PAINT.clone();

/* ROOT */
export const weaponRoot = new TransformNode("weapon.root", scene);

/* MATÉRIAUX */
// Corps doré, réserve et projectiles de la couleur de la peinture
const bodyMaterial = new StandardMaterial("weapon.bodyMaterial", scene);
bodyMaterial.diffuseColor  = BODY_COLOR;
bodyMaterial.specularColor = BODY_COLOR;
const paintMaterial = new StandardMaterial("weapon.paintMaterial", scene);
paintMaterial.diffuseColor  = paint;
paintMaterial.emissiveColor = paint.scale(PAINT_GLOW);
paintMaterial.specularColor = Color3.Black();

/* GÉNÉRATION DU PISTOLET */
// Corps, canon vers l'avant (+Z), poignée, réserve de peinture sur le dessus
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
// Bout du canon : point de départ des tirs
const muzzle = new TransformNode("weapon.muzzle", scene);
muzzle.parent     = weaponRoot;
muzzle.position.z = BODY_SIZE.z / 2 + BARREL_LENGTH;

/* ÉCLABOUSSURES */
// Un seul système, émis à la demande au point d'impact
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

/* OUTILS */
// Ce que la peinture peut toucher : le décor visible
function isTarget(mesh:AbstractMesh):boolean {
    return mesh.isPickable && mesh.isVisible && mesh.isEnabled() && !mesh.name.startsWith("weapon.");
}
// Éclaboussure de la couleur de la peinture
function splashAt(point:Vector3, color:Color3):void {
    splashEmitter.copyFrom(point);
    splash.color1    = new Color4(color.r, color.g, color.b, 1);
    splash.color2    = new Color4(color.r * .8, color.g * .8, color.b * .8, 1);
    splash.colorDead = new Color4(color.r, color.g, color.b, 0);
    splash.manualEmitCount = SPLASH_COUNT;
}

/* TIR */
// Une boule de peinture part du canon vers ce que vise le centre de l'écran
function fire():void {
    if( !equipped || cooldown > 0 || !arePlayerControlsEnabled() ) return;
    if( document.pointerLockElement !== scene.getEngine().getRenderingCanvas() ) return;
    cooldown = FIRE_DELAY;
    fired    = true;
    // Point visé
    // (la caméra est rattachée au joueur : origine = sa position dans le monde)
    const aim = playerCamera.getForwardRay(AIM_RANGE, playerCamera.getWorldMatrix(), playerCamera.globalPosition);
    const hit = scene.pickWithRay(aim, isTarget);
    const target = hit?.hit && hit.pickedPoint ? hit.pickedPoint : aim.origin.add(aim.direction.scale(AIM_RANGE));
    // Projectile
    const start = muzzle.getAbsolutePosition().clone();
    const mesh = MeshBuilder.CreateSphere("weapon.projectile", { diameter:PROJECTILE_SIZE, segments:6 }, scene);
    mesh.position.copyFrom(start);
    mesh.material   = paintMaterial.clone("weapon.projectileMaterial");
    mesh.isPickable = false;
    projectiles.push({ mesh, velocity:target.subtract(start).normalize().scale(SPEED), age:0 });
    // Trop de projectiles en vol : le plus ancien disparaît
    if( projectiles.length > MAX_PROJECTILES ) removeProjectile(0);
}
// Retire un projectile
function removeProjectile(index:number):void {
    const [projectile] = projectiles.splice(index, 1);
    projectile.mesh.material?.dispose();
    projectile.mesh.dispose();
}
// Vol des projectiles : gravité, impact sur le décor (rayon entre deux positions)
const flightRay = new Ray(Vector3.Zero(), Vector3.Forward(), 1);
function updateProjectiles(dt:number):void {
    cooldown = Math.max(cooldown - dt, 0);
    for( let i = projectiles.length - 1; i >= 0; i-- ) {
        const projectile = projectiles[i];
        projectile.age += dt;
        projectile.velocity.y -= GRAVITY * dt;
        const step = projectile.velocity.scale(dt);
        flightRay.origin.copyFrom(projectile.mesh.position);
        flightRay.length = step.length();
        step.normalizeToRef(flightRay.direction);
        const hit = scene.pickWithRay(flightRay, isTarget);
        if( hit?.hit && hit.pickedMesh && hit.pickedPoint ) {
            const color = (projectile.mesh.material as StandardMaterial).diffuseColor;
            splashAt(hit.pickedPoint, color);
            weaponHits.forEach(callback => callback(hit.pickedMesh!, hit.pickedPoint!));
            removeProjectile(i);
        }
        else if( projectile.age > PROJECTILE_LIFE ) removeProjectile(i);
        else projectile.mesh.position.addInPlace(step);
    }
}

/* HOOKS */
hooksMouseClick.set('weapon.fire', fire);
hooksRenderLoop.set('weapon.projectiles', updateProjectiles);

/* CONTRÔLES */
// Le joueur ramasse le pistolet : il le tient dans la main droite
export function equipWeapon():void {
    equipped = true;
    weaponRoot.parent = playerRoot;
    weaponRoot.position.copyFrom(HAND_POSITION);
    weaponRoot.rotation.setAll(0);
    setCrosshair(true);
}
export function isWeaponEquipped():boolean {
    return equipped;
}
// A-t-il déjà tiré au moins une fois ? (tutoriel)
export function hasFiredWeapon():boolean {
    return fired;
}
// Nouvelle couleur de peinture (la dernière obtenue)
export function setWeaponPaint(color:Color3):void {
    paint.copyFrom(color);
    paintMaterial.diffuseColor.copyFrom(color);
    paintMaterial.emissiveColor.copyFrom(color.scale(PAINT_GLOW));
}
