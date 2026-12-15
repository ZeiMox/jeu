import { Color3, DirectionalLight, type Mesh, MeshBuilder, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { type Atmosphere, setZoneAtmosphere } from "../atmosphere.ts";
import { ZONES } from "../config.ts";
import { setPlayerFallLimit } from "../player.ts";

/*
    Outil commun aux tableaux : une zone est un morceau de monde placé loin du couloir, sous son propre root.
    Seule la zone active est activée (perf) ; en y entrant, on applique son atmosphère.
    Chaque zone de tableau a un soleil, un point d'arrivée et un portail de sortie (un cadre ouvert sur les limbes).
    Le couloir lui-même est une zone : « limbo ».
 */

/* TYPES */
// Réglages d'une zone de tableau (voir ZONES dans config.ts)
export type ZoneSettings = {
    NAME         : string;
    OFFSET       : Vector3;
    SPAWN        : Vector3;
    SPAWN_YAW    : number;
    EXIT         : Vector3;
    EXIT_YAW     : number;
    ATMOSPHERE   : Atmosphere;
    SUN_DIRECTION: Vector3;
    SUN_COLOR    : Color3;
    SUN_INTENSITY: number;
    FALL_LIMIT_Y : number;
};
export type Zone = {
    name      : string;
    root      : TransformNode;
    atmosphere: Atmosphere | null; // null : atmosphère du couloir
    spawn     : Vector3;           // Point d'arrivée (monde)
    spawnYaw  : number;
    exit      : TransformNode | null; // Portail de sortie (son -Z local regarde vers la zone)
    fallLimitY: number | undefined;   // Hauteur de chute (monde) ; undefined : celle du couloir
    onEnter   : (() => void)[];    // Appelés à l'activation de la zone
    onExit    : (() => void)[];    // Appelés à sa désactivation
};

/* VARIABLES */
// Configurations
const { WIDTH, HEIGHT, CENTER_Y, BORDER, DEPTH, BACK_DEPTH, BORDER_COLOR, BACK_COLOR, GLOW_COLOR } = ZONES.PORTAL;
const { MAX_LIGHTS } = ZONES;
// Toutes les zones, par nom
export const zones:Map<string, Zone> = new Map();

/* OUTILS COMMUNS AUX ZONES */
// Matériau « peinture » : couleur plate, sans reflets, éventuellement lumineux
export function createZoneMaterial(name:string, color:Color3, emissive:Color3 = Color3.Black()):StandardMaterial {
    const material = new StandardMaterial(name, scene);
    material.diffuseColor          = color;
    material.emissiveColor         = emissive;
    material.specularColor         = Color3.Black();
    material.maxSimultaneousLights = MAX_LIGHTS;
    return material;
}
// Générateur pseudo-aléatoire à graine : le décor est le même à chaque partie
export function createRandom(seed:number):() => number {
    let state = seed;
    return () => {
        state = (state * 16807) % 2147483647;
        return (state - 1) / 2147483646;
    };
}

/* MATÉRIAUX DU PORTAIL */
// Moulure dorée
const borderMaterial = createZoneMaterial("zone.portal.borderMaterial", BORDER_COLOR);
borderMaterial.specularColor = BORDER_COLOR;
// Panneau qui porte le portail
const backMaterial = createZoneMaterial("zone.portal.backMaterial", BACK_COLOR);
// Ouverture : le blanc lumineux des limbes, qui « brûle » avec le bloom
const glowMaterial = new StandardMaterial("zone.portal.glowMaterial", scene);
glowMaterial.emissiveColor   = GLOW_COLOR;
glowMaterial.disableLighting = true;
glowMaterial.fogEnabled      = false;

/* COULOIR */
// Zone des limbes : son root est à l'origine, les éléments du couloir y sont rattachés (game/painting_enter.ts)
export const limboZone:Zone = {
    name      : "limbo",
    root      : new TransformNode("zone.limbo.root", scene),
    atmosphere: null,
    spawn     : Vector3.Zero(),
    spawnYaw  : 0,
    exit      : null,
    fallLimitY: undefined,
    onEnter   : [],
    onExit    : [],
};
zones.set(limboZone.name, limboZone);
// Zone où se trouve le joueur
export let activeZone:Zone = limboZone;

/* GÉNÉRATION */
// Portail de sortie : panneau, ouverture lumineuse et moulure, sous un root posé au sol
function createPortal(name:string, parent:TransformNode, position:Vector3, yaw:number):TransformNode {
    const portal = new TransformNode(`zone.${name}.portal`, scene);
    portal.parent     = parent;
    portal.position.copyFrom(position);
    portal.rotation.y = yaw;

    // Panneau solide derrière l'ouverture
    const back = MeshBuilder.CreateBox(`zone.${name}.portal.back`, {
        width : WIDTH + BORDER * 4,
        height: CENTER_Y + HEIGHT / 2 + BORDER * 2,
        depth : BACK_DEPTH,
    }, scene);
    back.position.set(0, (CENTER_Y + HEIGHT / 2 + BORDER * 2) / 2, BACK_DEPTH / 2);
    back.material        = backMaterial;
    back.checkCollisions = true;
    back.parent          = portal;

    // Ouverture lumineuse
    const glow = MeshBuilder.CreatePlane(`zone.${name}.portal.glow`, { width:WIDTH, height:HEIGHT }, scene);
    glow.position.set(0, CENTER_Y, -.01);
    glow.material = glowMaterial;
    glow.parent   = portal;

    // Moulure : haut, bas, gauche, droite
    const borders = [
        { width:WIDTH + BORDER * 2, height:BORDER, x:0, y:(HEIGHT + BORDER) / 2 },
        { width:WIDTH + BORDER * 2, height:BORDER, x:0, y:-(HEIGHT + BORDER) / 2 },
        { width:BORDER, height:HEIGHT, x:-(WIDTH + BORDER) / 2, y:0 },
        { width:BORDER, height:HEIGHT, x:(WIDTH + BORDER) / 2,  y:0 },
    ];
    borders.forEach(({ width, height, x, y }, i) => {
        const border:Mesh = MeshBuilder.CreateBox(`zone.${name}.portal.border.${i}`, { width, height, depth:DEPTH }, scene);
        border.position.set(x, CENTER_Y + y, -DEPTH / 2);
        border.material = borderMaterial;
        border.parent   = portal;
    });
    return portal;
}
// Nouvelle zone de tableau : root décalé et désactivé, soleil, portail de sortie
export function createZone(settings:ZoneSettings):Zone {
    const { NAME, OFFSET, SPAWN, SPAWN_YAW, EXIT, EXIT_YAW, ATMOSPHERE, SUN_DIRECTION, SUN_COLOR, SUN_INTENSITY, FALL_LIMIT_Y } = settings;
    const root = new TransformNode(`zone.${NAME}.root`, scene);
    root.position.copyFrom(OFFSET);

    // Soleil propre à la zone (éteint avec elle)
    const sun = new DirectionalLight(`zone.${NAME}.sun`, SUN_DIRECTION.clone(), scene);
    sun.diffuse   = SUN_COLOR;
    sun.specular  = Color3.Black();
    sun.intensity = SUN_INTENSITY;
    sun.parent    = root;

    const zone:Zone = {
        name      : NAME,
        root,
        atmosphere: ATMOSPHERE,
        spawn     : OFFSET.add(SPAWN),
        spawnYaw  : SPAWN_YAW,
        exit      : createPortal(NAME, root, EXIT, EXIT_YAW),
        fallLimitY: OFFSET.y + FALL_LIMIT_Y,
        onEnter   : [],
        onExit    : [],
    };
    root.setEnabled(false);
    zones.set(NAME, zone);
    return zone;
}

/* CONTRÔLES */
// Active une zone (et désactive la précédente) : visibilité, atmosphère, fonctions d'entrée / sortie
export function activateZone(zone:Zone):void {
    if( zone === activeZone ) return;
    activeZone.onExit.forEach(callback => callback());
    activeZone.root.setEnabled(false);
    activeZone = zone;
    zone.root.setEnabled(true);
    setZoneAtmosphere(zone.atmosphere);
    setPlayerFallLimit(zone.fallLimitY);
    zone.onEnter.forEach(callback => callback());
}
