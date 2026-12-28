import {
    type AbstractMesh, Color3, Color4, DynamicTexture, FresnelParameters, Mesh, MeshBuilder, ParticleSystem, Scalar, StandardMaterial,
    type Texture, TransformNode, Vector3
} from "@babylonjs/core";
import { scene } from "../base.ts";
import { ZONES, type WeaponMode } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { hasColor } from "../game/color_progress.ts";
import { hudMessages, setBossBar } from "../hud.ts";
import { particlesTexture } from "../particles.ts";
import { getPlayerPosition, placePlayer, pushPlayer } from "../player.ts";
import { type Shot, setWeaponModes, weaponTargets } from "../weapon.ts";
import { createRandom } from "./zone.ts";

//etat du boss
type State = "far" | "arriving" | "fighting" | "defeated" | "dying" | "gone";
type Fireball = { mesh:Mesh, trail:ParticleSystem, trailEmitter:Vector3, velocity:Vector3, age:number };
type Strike = { disc:Mesh, ring:Mesh, bolt:Mesh, center:Vector3, timer:number, struck:boolean };

//réglages du boss
const { SATAN, BOSS, LIGHTNING, SEED } = ZONES.MARTIN;
const {
    NAME, HEALTH, SCALE, ARRIVAL_TIME, ARC, ARC_SPEED, DISTANCE, DISTANCE_SWING, HEIGHT, HEIGHT_SWING, BOB_SPEED, FACE_SPEED,
    HITBOX, HITBOX_Y, HIT_FLASH, HIT_GUARD, HIT_COLOR, PHASE_2, PHASE_3, PHASE_PAUSE,
    ANNOUNCE_TIME, HINT_TIME, SHIELD_HITS, SHIELD_WIND_HITS, SHIELD_DOWN, SHIELD_GROW, SHIELD_SIZE, SHIELD_Y, SHIELD_COLOR, SHIELD_ALPHA, AURA_COLOR, AURA_RADIUS, AURA_THICKNESS, AURA_Y, RAYS, RAY_LENGTH, RAY_WIDTH, RAY_ALPHA, RAY_SPEED,
    EYE_GLOW, FIRST_DELAY, DELAY, DELAY_ENRAGED, LIGHTNING_CHANCE,
    FIREBALL_SPEED, FIREBALL_SPEED_ENRAGED, FIREBALL_VOLLEY, FIREBALL_GAP, FIREBALL_SPREAD, FIREBALL_RADIUS, FIREBALL_LIFE, FIREBALL_MAX,
    FIREBALL_COLOR, FIREBALL_HIT, FIREBALL_BLAST, HAND,
    STRIKE_WARNING, STRIKE_WARNING_ENRAGED, STRIKE_RADIUS, STRIKE_COUNT, STRIKE_COUNT_ENRAGED, STRIKE_SPREAD, STRIKE_TIME, STRIKE_HEIGHT, BOLT_RADIUS, WARNING_COLOR, WARNING_ALPHA,
    LIVES, INVULNERABLE, PUSH, PUSH_UP, DEFEATED_TIME, MODES, WIND_RADIUS, WIND_STAGGER, WIND_PUSH, PUSH_RETURN, PUSH_EASE,
    DEATH_TIME, DEATH_SINK, BURST, BURST_COLOR
} = BOSS;
const random = createRandom(SEED + 2);
//etat du combat
let state:State = "far"; 
let stateTime   = 0;
let time        = 0;
let flyTime     = 0;
let health      = HEALTH;
let lives       = LIVES;
let invulnerable = 0;
let hitFlash    = 0;
let guard       = 0;
let phase       = 1;
let phasePause  = 0;
let shieldHits  = 0;
let shieldTimer = 0;
let shieldGrow  = 0;
let announce    = "";
let announceTime = 0;
let attackTimer = FIRST_DELAY;
let lastLightning = false;
let sameAttacks   = 0;
let volleyLeft  = 0;
let volleyTimer = 0;
let pushBack    = 0;
let pushTarget  = 0;
let flash       = 0;
let bossModes:WeaponMode[] | null = null;
const arena = Vector3.Zero();
const respawn = { position:Vector3.Zero(), yaw:0 };
const arrivalStart = Vector3.Zero();

export const bossRoot = new TransformNode("martin.boss", scene);

//texture lumineux pour le boss et ses attaqques
const glowTexture = new DynamicTexture("martin.satan.glowTexture", SATAN.HALO_TEXTURE, scene, true);
{
    const size = SATAN.HALO_TEXTURE;
    const context = glowTexture.getContext() as CanvasRenderingContext2D;
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
    gradient.addColorStop(.45, "rgba(255, 255, 255, .45)");
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    glowTexture.hasAlpha = true;
    glowTexture.update();
}
function createFarMaterial(name:string, color:Color3, alpha:number, opacity:Texture | null):StandardMaterial {
    const material = new StandardMaterial(name, scene);
    material.diffuseColor    = Color3.Black();
    material.specularColor   = Color3.Black();
    material.emissiveColor   = color.clone();
    material.disableLighting = true;
    material.fogEnabled      = false;
    material.alpha           = alpha;
    material.opacityTexture  = opacity;
    material.backFaceCulling = false;
    return material;
}
const satanMaterial = createFarMaterial("martin.satan.material", SATAN.COLOR, SATAN.ALPHA, null);
const blurMaterial  = createFarMaterial("martin.satan.blurMaterial", SATAN.COLOR, SATAN.BLUR_ALPHA, null);
const haloMaterial  = createFarMaterial("martin.satan.haloMaterial", SATAN.HALO_COLOR, 1, glowTexture);
const mistMaterial  = createFarMaterial("martin.satan.mistMaterial", SATAN.MIST_COLOR, SATAN.MIST_ALPHA, null);
mistMaterial.opacityTexture = glowTexture;
const eyeMaterial   = createFarMaterial("martin.satan.eyeMaterial", EYE_GLOW, 1, null);
const auraMaterial  = createFarMaterial("martin.satan.auraMaterial", AURA_COLOR, 1, null);
const rayMaterial   = createFarMaterial("martin.satan.rayMaterial", AURA_COLOR, RAY_ALPHA, glowTexture);
const fireMaterial  = createFarMaterial("martin.boss.fireMaterial", FIREBALL_COLOR, 1, null);
const fireGlowMaterial = createFarMaterial("martin.boss.fireGlowMaterial", FIREBALL_COLOR, .8, glowTexture);
const warningMaterial  = createFarMaterial("martin.boss.warningMaterial", WARNING_COLOR, WARNING_ALPHA, null);
const ringMaterial     = createFarMaterial("martin.boss.ringMaterial", WARNING_COLOR.scale(1.5), 1, null);
const boltMaterial     = createFarMaterial("martin.boss.boltMaterial", LIGHTNING.COLOR, 1, null);
const shieldMaterial   = createFarMaterial("martin.boss.shieldMaterial", SHIELD_COLOR, SHIELD_ALPHA, null);
shieldMaterial.backFaceCulling = true;
shieldMaterial.opacityFresnelParameters = new FresnelParameters({ leftColor:Color3.White(), rightColor:Color3.Black(), power:2, bias:0 });
function decor<T extends AbstractMesh>(mesh:T, parent:TransformNode, material:StandardMaterial):T {
    mesh.parent     = parent;
    mesh.material   = material;
    mesh.isPickable = false;
    return mesh;
}

//création de satan
function createSatanFigure():Mesh {
    const parts:Mesh[] = [];
    const add = (mesh:Mesh, x:number, y:number, z:number, rotationZ = 0, rotationX = 0) => {
        mesh.position.set(x, y, z);
        mesh.rotation.set(rotationX, 0, rotationZ);
        parts.push(mesh);
    };
    for( const side of [-1, 1] ) {
        add(MeshBuilder.CreateCylinder("martin.satan.leg", { diameterTop:.075, diameterBottom:.045, height:.46, tessellation:8 }, scene),
            side * .055, .23, 0, side * .08);
    }
    const torso = MeshBuilder.CreateCylinder("martin.satan.torso", { diameterTop:.22, diameterBottom:.12, height:.32, tessellation:10 }, scene);
    torso.scaling.z = .6;
    add(torso, 0, .6, 0);
    const cape = MeshBuilder.CreateCylinder("martin.satan.cape", { diameterTop:.24, diameterBottom:.36, height:.56, tessellation:10 }, scene);
    cape.scaling.z = .22;
    add(cape, 0, .47, -.05, 0, -.08);
    add(MeshBuilder.CreateSphere("martin.satan.head", { diameter:.1, segments:8 }, scene), 0, .82, 0);
    add(MeshBuilder.CreateCylinder("martin.satan.crest", { diameterTop:0, diameterBottom:.04, height:.09, tessellation:6 }, scene), 0, .9, -.01);
    const raise = .55;
    const hands = [-1, 1].map(side => {
        const shoulder = new Vector3(side * .1, .73, 0);
        const direction = new Vector3(side * Math.sin(raise), Math.cos(raise), 0);
        const length = .34;
        const center = shoulder.add(direction.scale(length / 2));
        add(MeshBuilder.CreateCylinder("martin.satan.arm", { diameterTop:.04, diameterBottom:.055, height:length, tessellation:8 }, scene),
            center.x, center.y, center.z, -side * raise);
        return shoulder.add(direction.scale(length));
    });
    const shield = MeshBuilder.CreateCylinder("martin.satan.shield", { diameter:.2, height:.02, tessellation:16 }, scene);
    add(shield, hands[0].x - .02, hands[0].y, hands[0].z, .4, Math.PI / 2);
    add(MeshBuilder.CreateCylinder("martin.satan.spear", { diameter:.012, height:.9, tessellation:5 }, scene),
        hands[1].x, hands[1].y + .1, hands[1].z, -.12);
    add(MeshBuilder.CreateCylinder("martin.satan.spearHead", { diameterTop:0, diameterBottom:.035, height:.08, tessellation:5 }, scene),
        hands[1].x - .055, hands[1].y + .58, hands[1].z, -.12);
    return Mesh.MergeMeshes(parts, true)!;
}
const satanRoot = new TransformNode("martin.satan", scene);
satanRoot.parent = bossRoot;
const figurePivot = new TransformNode("martin.satan.pivot", scene);
figurePivot.parent = satanRoot;
const satan = decor(createSatanFigure(), figurePivot, satanMaterial);
satan.name = "martin.satan.figure";
satan.scaling.setAll(SATAN.HEIGHT);
const satanBlur = decor(satan.clone("martin.satan.blur"), figurePivot, blurMaterial);
satanBlur.scaling.setAll(SATAN.HEIGHT * SATAN.BLUR_SCALE);
satanBlur.position.y = -SATAN.HEIGHT * (SATAN.BLUR_SCALE - 1) / 2;
const eyes = [-1, 1].map(side => {
    const eye = decor(MeshBuilder.CreateSphere("martin.satan.eye", { diameter:.018, segments:6 }, scene), satan, eyeMaterial);
    eye.position.set(side * .02, .825, .045);
    return eye;
});
const hitbox = MeshBuilder.CreateSphere("martin.satan.hitbox", { diameter:1, segments:8 }, scene);
hitbox.parent = figurePivot;
hitbox.scaling.copyFrom(HITBOX.scale(SATAN.HEIGHT));
hitbox.position.y = HITBOX_Y * SATAN.HEIGHT;
hitbox.visibility = 0;
hitbox.isPickable = false;
const shield = MeshBuilder.CreateSphere("martin.satan.shield", { diameter:1, segments:16 }, scene);
shield.parent     = figurePivot;
shield.material   = shieldMaterial;
shield.position.y = SHIELD_Y * SATAN.HEIGHT;
shield.isPickable = false;
shield.setEnabled(false);
const hand = new TransformNode("martin.satan.hand", scene);
hand.parent = figurePivot;
hand.position.copyFrom(HAND.scale(SATAN.HEIGHT));
const halo = decor(MeshBuilder.CreatePlane("martin.satan.halo", { size:SATAN.HEIGHT * SATAN.HALO_SIZE }, scene), satanRoot, haloMaterial);
halo.position.set(0, SATAN.HEIGHT * .6, SATAN.HEIGHT * .15);
const mists = Array.from({ length:SATAN.MIST_COUNT }, (_, i) => {
    const size = SATAN.MIST_SIZE_MIN + random() * (SATAN.MIST_SIZE_MAX - SATAN.MIST_SIZE_MIN);
    const mist = decor(MeshBuilder.CreatePlane(`martin.satan.mist.${i}`, { size }, scene), satanRoot, mistMaterial);
    const base = new Vector3((random() - .5) * SATAN.HEIGHT * .9, random() * SATAN.HEIGHT * .75, (random() - .6) * SATAN.HEIGHT * .3);
    mist.position.copyFrom(base);
    mist.billboardMode = Mesh.BILLBOARDMODE_ALL;
    return { mist, base, phase:random() * Math.PI * 2 };
});
const aura = new TransformNode("martin.satan.aura", scene);
aura.parent = satanRoot;
aura.position.set(0, AURA_Y * SATAN.HEIGHT, .04 * SATAN.HEIGHT);
const auraRing = decor(MeshBuilder.CreateTorus("martin.satan.auraRing", {
    diameter:AURA_RADIUS * 2 * SATAN.HEIGHT, thickness:AURA_THICKNESS * SATAN.HEIGHT, tessellation:48
}, scene), aura, auraMaterial);
auraRing.rotation.x = Math.PI / 2;
const rays = new TransformNode("martin.satan.rays", scene);
rays.parent = aura;
for( let i = 0; i < RAYS; i++ ) {
    const length = RAY_LENGTH * SATAN.HEIGHT * (i % 2 === 0 ? 1 : .65);
    const ray = decor(MeshBuilder.CreatePlane(`martin.satan.ray.${i}`, { width:RAY_WIDTH * SATAN.HEIGHT, height:length }, scene), rays, rayMaterial);
    const angle = i / RAYS * Math.PI * 2;
    const distance = AURA_RADIUS * SATAN.HEIGHT + length / 2;
    ray.position.set(Math.sin(angle) * distance, Math.cos(angle) * distance, .01 * SATAN.HEIGHT);
    ray.rotation.z = -angle;
}
//on prépare les boules de feu et explosion 
const fireballs:Fireball[] = Array.from({ length:FIREBALL_MAX }, (_, i) => {
    const mesh = MeshBuilder.CreateSphere(`martin.boss.fireball.${i}`, { diameter:FIREBALL_RADIUS * 2, segments:8 }, scene);
    mesh.parent   = bossRoot;
    mesh.material = fireMaterial;
    mesh.setEnabled(false);
    const glow = decor(MeshBuilder.CreatePlane(`martin.boss.fireball.${i}.glow`, { size:FIREBALL_RADIUS * 5 }, scene), mesh, fireGlowMaterial);
    glow.billboardMode = Mesh.BILLBOARDMODE_ALL;
    const trailEmitter = Vector3.Zero();
    const trail = new ParticleSystem(`martin.boss.fireball.${i}.trail`, 80, scene);
    trail.particleTexture = particlesTexture;
    trail.emitter      = trailEmitter;
    trail.emitRate     = 60;
    trail.color1       = new Color4(1, .55, .1, 1);
    trail.color2       = new Color4(1, .2, .05, 1);
    trail.colorDead    = new Color4(.2, 0, 0, 0);
    trail.minSize      = .25;
    trail.maxSize      = .7;
    trail.minLifeTime  = .25;
    trail.maxLifeTime  = .6;
    trail.minEmitPower = .2;
    trail.maxEmitPower = .8;
    trail.gravity      = new Vector3(0, 2, 0);
    trail.blendMode    = ParticleSystem.BLENDMODE_ADD;
    return { mesh, trail, trailEmitter, velocity:Vector3.Zero(), age:0 };
});
const burstEmitter = Vector3.Zero();
const burst = new ParticleSystem("martin.boss.burst", BURST * 2, scene);
burst.particleTexture = particlesTexture;
burst.emitter         = burstEmitter;
burst.emitRate        = 0;
burst.color1          = BURST_COLOR;
burst.color2          = new Color4(BURST_COLOR.r, BURST_COLOR.g * .4, 0, 1);
burst.colorDead       = new Color4(0, 0, 0, 0);
burst.minSize         = .2;
burst.maxSize         = .7;
burst.minLifeTime     = .4;
burst.maxLifeTime     = 1.1;
burst.minEmitPower    = 2;
burst.maxEmitPower    = 7;
burst.direction1      = new Vector3(-1, -.3, -1);
burst.direction2      = new Vector3(1, 1.5, 1);
burst.gravity         = new Vector3(0, -6, 0);
burst.blendMode       = ParticleSystem.BLENDMODE_ADD;
burst.start();
function burstAt(local:Vector3, count:number):void {
    burstEmitter.copyFrom(local).addInPlace(bossRoot.getAbsolutePosition());
    burst.manualEmitCount = count;
}

const strikes:Strike[] = Array.from({ length:STRIKE_COUNT_ENRAGED }, (_, i) => {
    const disc = decor(MeshBuilder.CreateDisc(`martin.boss.warning.${i}`, { radius:1, tessellation:40 }, scene), bossRoot, warningMaterial);
    disc.rotation.x = Math.PI / 2;
    const ring = decor(MeshBuilder.CreateTorus(`martin.boss.warningRing.${i}`, { diameter:2, thickness:.08, tessellation:40 }, scene), bossRoot, ringMaterial);
    const path:Vector3[] = [];
    for( let s = 0; s <= LIGHTNING.SEGMENTS; s++ ) {
        const jitter = s === LIGHTNING.SEGMENTS ? 0 : LIGHTNING.JITTER * .5;
        path.push(new Vector3((random() - .5) * jitter, STRIKE_HEIGHT * (1 - s / LIGHTNING.SEGMENTS), (random() - .5) * jitter));
    }
    const bolt = decor(MeshBuilder.CreateTube(`martin.boss.bolt.${i}`, { path, radius:BOLT_RADIUS, tessellation:5 }, scene), bossRoot, boltMaterial);
    for( const mesh of [disc, ring, bolt] ) mesh.setEnabled(false);
    return { disc, ring, bolt, center:Vector3.Zero(), timer:-1, struck:false };
});

//fonction utile pendant le combat
function playerLocal():Vector3 {
    return getPlayerPosition().subtract(bossRoot.getAbsolutePosition());
}
function playerChest():Vector3 {
    return playerLocal().addInPlaceFromFloats(0, 1, 0);
}
function phaseOf(value:number):number {
    return value > PHASE_2 ? 1 : value > PHASE_3 ? 2 : 3;
}
function isEnraged():boolean {
    return phase === 3;
}
function isShielded():boolean {
    return phase === 2 && shieldHits > 0;
}
function say(text:string):void {
    announce = text;
    announceTime = ANNOUNCE_TIME;
}
function flightPosition(result:Vector3):Vector3 {
    const angle    = Math.sin(flyTime * ARC_SPEED) * ARC;
    const distance = DISTANCE + Math.sin(flyTime * ARC_SPEED * 1.7 + 1) * DISTANCE_SWING + pushBack;
    const height   = HEIGHT + Math.sin(flyTime * BOB_SPEED) * HEIGHT_SWING;
    return result.set(arena.x + Math.sin(angle) * distance, arena.y + height, arena.z + Math.cos(angle) * distance);
}
function showBar():void {
    setBossBar({ name:NAME, health:health / HEALTH, shield:phase === 2 ? shieldHits / SHIELD_HITS : null, lives, maxLives:LIVES });
}
function setState(next:State):void {
    state = next;
    stateTime = 0;
}

//attaques du boss
function throwFireball():void {
    const fireball = fireballs.find(entry => !entry.mesh.isEnabled());
    if( !fireball ) return;
    satanRoot.computeWorldMatrix(true);
    figurePivot.computeWorldMatrix(true);
    hand.computeWorldMatrix(true);
    const start = hand.getAbsolutePosition().subtract(bossRoot.getAbsolutePosition());
    const target = playerChest().addInPlaceFromFloats((random() - .5) * FIREBALL_SPREAD * 2, 0, (random() - .5) * FIREBALL_SPREAD * 2);
    fireball.mesh.position.copyFrom(start);
    target.subtract(start).normalize().scaleToRef(isEnraged() ? FIREBALL_SPEED_ENRAGED : FIREBALL_SPEED, fireball.velocity);
    fireball.age = 0;
    fireball.mesh.setEnabled(true);
    fireball.mesh.isPickable = true;
    fireball.trail.start();
}
function removeFireball(fireball:Fireball, explode:boolean):void {
    if( explode ) burstAt(fireball.mesh.position, BURST / 3);
    fireball.mesh.setEnabled(false);
    fireball.mesh.isPickable = false;
    fireball.trail.stop();
}
function prepareStrike(center:Vector3):void {
    const strike = strikes.find(entry => entry.timer < 0);
    if( !strike ) return;
    strike.center.copyFrom(center);
    strike.timer  = 0;
    strike.struck = false;
    strike.disc.position.copyFrom(center);
    strike.ring.position.copyFrom(center);
    strike.bolt.position.copyFrom(center);
    strike.disc.setEnabled(true);
    strike.ring.setEnabled(true);
}
function attack():void {
    const lightning = sameAttacks >= 2 ? !lastLightning : random() < LIGHTNING_CHANCE;
    sameAttacks   = lightning === lastLightning ? sameAttacks + 1 : 1;
    lastLightning = lightning;
    if( lightning ) {
        const ground = playerLocal();
        ground.y = arena.y + .06;
        prepareStrike(ground);
        const extra = (isEnraged() ? STRIKE_COUNT_ENRAGED : STRIKE_COUNT) - 1;
        for( let i = 0; i < extra; i++ ) {
            const angle = random() * Math.PI * 2;
            prepareStrike(ground.add(new Vector3(Math.sin(angle) * STRIKE_SPREAD, 0, Math.cos(angle) * STRIKE_SPREAD)));
        }
    }
    else {
        volleyLeft  = FIREBALL_VOLLEY + (isEnraged() ? 1 : 0);
        volleyTimer = 0;
    }
}
//blesse et repousse le joueur
function hurtPlayer(from:Vector3):void {
    if( invulnerable > 0 || state !== "fighting" ) return;
    lives--;
    invulnerable = INVULNERABLE;
    const away = playerLocal().subtract(from);
    away.y = 0;
    if( away.lengthSquared() < 1e-4 ) away.set(0, 0, -1);
    away.normalize().scaleInPlace(PUSH);
    pushPlayer(new Vector3(away.x, PUSH_UP, away.z));
    showBar();
    if( lives <= 0 ) {
        clearAttacks();
        setState("defeated");
    }
}

function updateFireballs(dt:number):void {
    const chest = playerChest();
    for( const fireball of fireballs ) {
        if( !fireball.mesh.isEnabled() ) continue;
        fireball.age += dt;
        fireball.mesh.position.addInPlace(fireball.velocity.scale(dt));
        fireball.trailEmitter.copyFrom(fireball.mesh.position).addInPlace(bossRoot.getAbsolutePosition());
        const position = fireball.mesh.position;
        if( Vector3.Distance(position, chest) < FIREBALL_HIT ) {
            hurtPlayer(position);
            removeFireball(fireball, true);
        }
        else if( position.y < arena.y + FIREBALL_RADIUS * .5 ) {
            if( Vector3.Distance(position, chest) < FIREBALL_BLAST ) hurtPlayer(position);
            removeFireball(fireball, true);
        }
        else if( fireball.age > FIREBALL_LIFE ) removeFireball(fireball, false);
    }
}
function updateStrikes(dt:number):void {
    const warning = isEnraged() ? STRIKE_WARNING_ENRAGED : STRIKE_WARNING;
    const player = playerLocal();
    for( const strike of strikes ) {
        if( strike.timer < 0 ) continue;
        strike.timer += dt;
        const t = Math.min(strike.timer / warning, 1);
        strike.disc.scaling.setAll(STRIKE_RADIUS * (.35 + .65 * t));
        strike.ring.scaling.setAll(STRIKE_RADIUS * (1.6 - .6 * t));
        if( !strike.struck && strike.timer >= warning ) {
            strike.struck = true;
            strike.bolt.setEnabled(true);
            flash = 1;
            burstAt(strike.center, BURST / 4);
            const dx = player.x - strike.center.x;
            const dz = player.z - strike.center.z;
            if( dx * dx + dz * dz < STRIKE_RADIUS * STRIKE_RADIUS && Math.abs(player.y - strike.center.y) < 2.5 ) hurtPlayer(strike.center);
        }
        if( strike.timer >= warning + STRIKE_TIME ) {
            strike.timer = -1;
            for( const mesh of [strike.disc, strike.ring, strike.bolt] ) mesh.setEnabled(false);
        }
    }
    warningMaterial.alpha = WARNING_ALPHA * (.7 + .3 * Math.sin(time * 18));
}
//bouclier durant les changements de phase
function raiseShield():void {
    shieldHits = SHIELD_HITS;
    shieldGrow = 0;
    shield.setEnabled(true);
    shield.isPickable = true;
    shield.scaling.setAll(.001);
}
function dropShield(explode:boolean):void {
    if( explode && shield.isEnabled() ) burstAt(shield.getAbsolutePosition().subtract(bossRoot.getAbsolutePosition()), BURST);
    shieldHits = 0;
    shield.setEnabled(false);
    shield.isPickable = false;
}
function enterPhase(next:number):void {
    phase = next;
    phasePause = PHASE_PAUSE;
    volleyLeft = 0;
    sweepFireballs(null);
    flash = 1;
    if( phase === 2 ) {
        raiseShield();
        say("Satan s'entoure d'un bouclier de flammes : brise-le !");
    }
    else {
        dropShield(true);
        say("Satan est furieux : il frappe plus vite !");
    }
    attackTimer = DELAY_ENRAGED;
    showBar();
}
function updateShield(dt:number):void {
    if( phase !== 2 ) return;
    if( shieldHits > 0 ) {
        shieldGrow = Math.min(shieldGrow + dt / SHIELD_GROW, 1);
        const ease = shieldGrow * shieldGrow * (3 - 2 * shieldGrow);
        shield.scaling.copyFrom(SHIELD_SIZE.scale(SATAN.HEIGHT * Math.max(ease, .001)));
        shieldMaterial.alpha = SHIELD_ALPHA * (.8 + .2 * Math.sin(time * 5));
        return;
    }
    shieldTimer -= dt;
    if( shieldTimer <= 0 ) {
        raiseShield();
        say("Le bouclier se reforme…");
        showBar();
    }
}

//arreter les attaques 
function clearAttacks():void {
    for( const fireball of fireballs ) removeFireball(fireball, false);
    for( const strike of strikes ) {
        strike.timer = -1;
        for( const mesh of [strike.disc, strike.ring, strike.bolt] ) mesh.setEnabled(false);
    }
    volleyLeft = 0;
}

//oriente le boss vers le joueur et règle son apparence pendant le combat
function facePlayer(dt:number):void {
    const player = playerLocal();
    const wanted = Math.atan2(satanRoot.position.x - player.x, satanRoot.position.z - player.z);
    const delta = Math.atan2(Math.sin(wanted - satanRoot.rotation.y), Math.cos(wanted - satanRoot.rotation.y));
    satanRoot.rotation.y += Scalar.Clamp(delta, -FACE_SPEED * dt, FACE_SPEED * dt);
}
function setFade(fade:number):void {
    satanMaterial.alpha = SATAN.ALPHA * fade;
    blurMaterial.alpha  = SATAN.BLUR_ALPHA * fade;
    haloMaterial.alpha  = fade;
    mistMaterial.alpha  = SATAN.MIST_ALPHA * fade;
    auraMaterial.alpha  = fade;
    rayMaterial.alpha   = RAY_ALPHA * fade;
    eyeMaterial.alpha   = fade;
}
function setAura(amount:number):void {
    aura.scaling.setAll(Math.max(amount, .001));
    aura.setEnabled(amount > 0);
    for( const eye of eyes ) eye.setEnabled(amount > 0);
}

//position du boss pendant le combat
const fightPosition = Vector3.Zero();
hooksRenderLoop.set('martin.boss', (dt:number) => {
    if( !bossRoot.isEnabled() || state === "gone" ) return;
    time      += dt;
    stateTime += dt;
    flash = Math.max(flash - dt / LIGHTNING.DURATION, 0);
    hitFlash = Math.max(hitFlash - dt, 0);
    guard = Math.max(guard - dt, 0);
    announceTime = Math.max(announceTime - dt, 0);
    invulnerable = Math.max(invulnerable - dt, 0);

    figurePivot.rotation.z = Math.sin(time * SATAN.SWAY_SPEED) * SATAN.SWAY;
    SATAN.HALO_COLOR.scaleToRef(1 + Math.sin(time * SATAN.SWAY_SPEED * 3) * SATAN.HALO_PULSE, haloMaterial.emissiveColor);
    SATAN.COLOR.addToRef(HIT_COLOR.scale(hitFlash / HIT_FLASH), satanMaterial.emissiveColor);
    rays.rotation.z = time * RAY_SPEED;
    for( const { mist, base, phase } of mists ) {
        mist.position.set(
            base.x + Math.sin(time * SATAN.MIST_SPEED + phase) * SATAN.MIST_DRIFT,
            base.y + Math.sin(time * SATAN.MIST_SPEED * .7 + phase) * SATAN.MIST_DRIFT * .4,
            base.z
        );
    }

    if( state === "arriving" ) {
        const t = Math.min(stateTime / ARRIVAL_TIME, 1);
        const ease = t * t * (3 - 2 * t);
        Vector3.LerpToRef(arrivalStart, flightPosition(fightPosition), ease, satanRoot.position);
        satanRoot.scaling.setAll(Scalar.Lerp(1, SCALE, ease));
        figurePivot.rotation.y = Math.PI * ease;
        setAura(ease);
        facePlayer(dt);
        if( t >= 1 ) {
            setState("fighting");
            hitbox.isPickable = true;
            attackTimer = FIRST_DELAY;
        }
        return;
    }

    if( state === "dying" ) {
        const t = Math.min(stateTime / DEATH_TIME, 1);
        satanRoot.position.y -= DEATH_SINK / DEATH_TIME * dt;
        figurePivot.rotation.x = -t * .6;
        setFade(1 - t);
        if( t >= 1 ) {
            setState("gone");
            satanRoot.setEnabled(false);
            setBossBar(null);
        }
        return;
    }

    if( state === "fighting" || state === "defeated" ) {
        flyTime += dt;
        pushTarget = Math.max(pushTarget - pushTarget * PUSH_RETURN * dt, 0);
        pushBack  += (pushTarget - pushBack) * Math.min(PUSH_EASE * dt, 1);
        satanRoot.position.copyFrom(flightPosition(fightPosition));
        facePlayer(dt);
        updateFireballs(dt);
        updateStrikes(dt);
        updateShield(dt);
    }
    if( state === "defeated" ) {
        if( stateTime >= DEFEATED_TIME ) startFight();
        return;
    }
    if( state !== "fighting" ) return;

    if( phasePause > 0 ) {
        phasePause -= dt;
        return;
    }
    attackTimer -= dt;
    if( attackTimer <= 0 ) {
        attack();
        attackTimer = isEnraged() ? DELAY_ENRAGED : DELAY;
    }
    if( volleyLeft > 0 ) {
        volleyTimer -= dt;
        if( volleyTimer <= 0 ) {
            throwFireball();
            volleyLeft--;
            volleyTimer = FIREBALL_GAP;
        }
    }
});

function resetPhases():void {
    phase = 1;
    phasePause = 0;
    guard = 0;
    shieldTimer = 0;
    announceTime = 0;
    dropShield(false);
}
function startFight():void {
    clearAttacks();
    resetPhases();
    health = HEALTH;
    lives  = LIVES;
    invulnerable = 0;
    pushBack = 0;
    pushTarget = 0;
    attackTimer = FIRST_DELAY;
    setState("fighting");
    placePlayer(bossRoot.getAbsolutePosition().add(respawn.position), respawn.yaw);
    showBar();
}
function sweepFireballs(around:Vector3 | null):void {
    for( const fireball of fireballs ) {
        if( !fireball.mesh.isEnabled() ) continue;
        if( around && Vector3.Distance(fireball.mesh.position, around) > WIND_RADIUS ) continue;
        removeFireball(fireball, true);
    }
}
//cibles pour les boules 
weaponTargets.set('martin.boss', () => {
    if( state !== "fighting" ) return [];
    const targets = fireballs.filter(entry => entry.mesh.isEnabled()).map(entry => entry.mesh.getAbsolutePosition().clone());
    targets.push(hitbox.getAbsolutePosition().clone());
    return targets;
});
//message pendant le combat
hudMessages.set('martin.boss', () => {
    if( !bossRoot.isEnabled() ) return null;
    if( state === "arriving" ) return "Satan se retourne vers toi…";
    if( state === "defeated" ) return "Satan t'a terrassé… le combat reprend";
    if( state === "dying" ) return "Satan retombe dans l'abîme !";
    if( state !== "fighting" ) return null;
    const player = playerLocal();
    const inDanger = strikes.some(strike => strike.timer >= 0 && !strike.struck
        && (player.x - strike.center.x) ** 2 + (player.z - strike.center.z) ** 2 < STRIKE_RADIUS * STRIKE_RADIUS);
    if( inDanger ) return "La foudre va tomber : sors du cercle !";
    if( announceTime > 0 ) return announce;
    if( stateTime < HINT_TIME ) return bossModes
        ? `[Clic] Tire sur Satan · ${bossModes.map(({ LABEL }, i) => `[${i + 1}] ${LABEL}`).join(" · ")}`
        : "[Clic] Tire sur Satan · esquive le feu et la foudre";
    if( stateTime < HINT_TIME * 2 && bossModes ) return bossModes.map(mode => mode.NAME === "wind"
        ? "Le vent des sommets balaie le feu et fait reculer Satan"
        : "L'étoile guide ton tir vers sa cible").join(" · ");
    return null;
});

export function placeBoss(center:Vector3, respawnPosition:Vector3, respawnYaw:number):void {
    arena.copyFrom(center);
    respawn.position.copyFrom(respawnPosition);
    respawn.yaw = respawnYaw;
}
export function resetBoss(defeated:boolean):void {
    clearAttacks();
    resetPhases();
    setState(defeated ? "gone" : "far");
    satanRoot.setEnabled(!defeated);
    satanRoot.position.copyFrom(SATAN.POSITION);
    satanRoot.rotation.set(0, 0, 0);
    satanRoot.scaling.setAll(1);
    figurePivot.rotation.set(0, 0, 0);
    hitbox.isPickable = false;
    setAura(0);
    setFade(1);
    health = HEALTH;
    lives  = LIVES;
    flyTime = 0;
    pushBack = 0;
    pushTarget = 0;
    flash = 0;
    setBossBar(null);
}
export function startBoss():void {
    if( state !== "far" ) return;
    arrivalStart.copyFrom(satanRoot.position);
    setState("arriving");
    resetPhases();
    health = HEALTH;
    lives  = LIVES;
    bossModes = MODES.filter(mode => hasColor(mode.PAINTING));
    setWeaponModes(bossModes.length > 0 ? bossModes : null);
    if( bossModes.length === 0 ) bossModes = null;
    showBar();
}
export function stopBoss():void {
    clearAttacks();
    setBossBar(null);
    if( bossModes ) setWeaponModes(null);
    bossModes = null;
}

//le boss réagit au tir du joueur quand il le touche
export function hitBoss(mesh:AbstractMesh, point:Vector3, shot:Shot):void {
    if( state !== "fighting" ) return;
    const local = point.subtract(bossRoot.getAbsolutePosition());
    const wind  = shot.mode === "wind";
    const fireball = fireballs.find(entry => entry.mesh === mesh);
    if( fireball ) {
        removeFireball(fireball, true);
        if( wind ) sweepFireballs(local);
        return;
    }
    if( mesh !== hitbox && mesh !== shield ) {
        if( wind ) sweepFireballs(local);
        return;
    }
    if( mesh === shield ) {
        if( wind ) sweepFireballs(local);
        if( !isShielded() ) return;
        shieldHits = Math.max(shieldHits - (wind ? SHIELD_WIND_HITS : 1), 0);
        burstAt(local, BURST / 6);
        shieldMaterial.alpha = Math.min(SHIELD_ALPHA * 2.5, 1);
        if( shieldHits === 0 ) {
            dropShield(true);
            shieldTimer = SHIELD_DOWN;
            say("Le bouclier cède : frappe Satan !");
        }
        showBar();
        return;
    }
    if( guard > 0 || phasePause > 0 || isShielded() ) {
        burstAt(local, BURST / 12);
        if( wind ) sweepFireballs(local);
        return;
    }
    health--;
    guard = HIT_GUARD;
    hitFlash = HIT_FLASH;
    burstAt(local, BURST / 5);
    if( wind ) {
        sweepFireballs(null);
        pushTarget = WIND_PUSH;
        attackTimer += WIND_STAGGER;
    }
    showBar();
    if( health > 0 && phaseOf(health) !== phase ) enterPhase(phaseOf(health));
    if( health <= 0 ) {
        clearAttacks();
        dropShield(true);
        hitbox.isPickable = false;
        burstAt(local, BURST);
        flash = 1;
        setState("dying");
        if( bossModes ) setWeaponModes(null);
        bossModes = null;
    }
}
export function isBossDefeated():boolean {
    return state === "gone";
}
export function isBossActive():boolean {
    return state !== "far" && state !== "gone";
}
export function getBossFlash():number {
    return flash;
}
