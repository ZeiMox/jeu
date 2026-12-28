import { type TransformNode, Vector3 } from "@babylonjs/core";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { PAINTING_ENTER } from "../config.ts";
import { getPlayerPosition, placePlayer, playerCamera, playerOnBoard, playerRoot, setPlayerControls } from "../player.ts";
import { corridorRoot } from "../corridor/corridor.ts";
import { frameCanvases, frameImages, frameRoots, getFrameFrontPosition } from "../corridor/frames.ts";
import { farLightRoot } from "../corridor/far_light.ts";
import { pitRoot } from "../corridor/pit.ts";
import { startGroundMist, stopGroundMist } from "../particles.ts";
import { mistWallRoot, startMistWall, stopMistWall } from "../mist_wall.ts";
import { railsRoot } from "../rails.ts";
import { wagonRoot } from "../wagon.ts";
import { doorRoot } from "../door.ts";
import { leverRoot } from "../lever.ts";
import { whalesRoot } from "../corridor/whales.ts";
import { butterfliesRoot } from "../corridor/butterflies.ts";
import { activateZone, activeZone, limboZone, zones } from "../paintings/zone.ts";
import { getFullScreenRect, getMeshScreenRect, hideOverlay, lerpRect, type ScreenRect, setOverlayLook, setOverlayRect, showOverlay } from "../overlay.ts";
import { interactions, setInteractionsEnabled } from "./interactions.ts";

type Step = { duration:number; update:(t:number) => void };

const {
    DISTANCE, HEIGHT_DIFF, FACING_DOT, PRIORITY, EXIT_DISTANCE, PLACE_LIFT,
    GROW_TIME, HOLD_TIME, FADE_TIME, SHOW_TIME, SHRINK_TIME, FADE_ZOOM, GROW_APPEAR, SHRINK_DISAPPEAR
} = PAINTING_ENTER;
const steps:Step[] = [];
let stepTime = 0;
let enteredFrame:string | null = null;

//on met tous les éléments dans une même zone
for( const root of [corridorRoot, pitRoot, farLightRoot, railsRoot, wagonRoot, mistWallRoot, doorRoot, leverRoot, whalesRoot, butterfliesRoot, ...frameRoots.values()] ) {
    root.parent = limboZone.root;
}
limboZone.onEnter.push(startGroundMist, startMistWall);
limboZone.onExit.push(stopGroundMist, stopMistWall);

function ease(t:number):number {
    return t * t * (3 - 2 * t);
}
function getFront(node:TransformNode):Vector3 {
    const yaw = node.rotation.y;
    return new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
}
// on regarde la distance entre la peinture et le joueur
function getApproachDistance(point:Vector3, front:Vector3):number | null {
    if( playerOnBoard || steps.length > 0 ) return null;
    const player = getPlayerPosition();
    const toPoint = new Vector3(point.x - player.x, 0, point.z - player.z);
    const distance = toPoint.length();
    if( distance > DISTANCE || Math.abs(player.y - point.y) > HEIGHT_DIFF ) return null;
    if( Vector3.Dot(toPoint, front) > 0 ) return null;
    const forward = playerRoot.forward;
    forward.y = 0;
    if( Vector3.Dot(forward.normalize(), toPoint.normalize()) < FACING_DOT ) return null;
    return distance;
}
function setControls(enabled:boolean):void {
    setPlayerControls(enabled);
    setInteractionsEnabled(enabled);
}
// fonction pour rentrer dans la peinture
function enterPainting(name:string):void {
    const zone   = zones.get(name)!;
    const canvas = frameCanvases.get(name)!;
    enteredFrame = name;
    setControls(false);
// animation de quand on rentre dans la peinture
    const from:ScreenRect = getMeshScreenRect(canvas, playerCamera);
    showOverlay(frameImages.get(name)!);
    setOverlayRect(from);
    setOverlayLook(0, 1);
    steps.push(
        { duration:GROW_TIME, update:t => {
            setOverlayRect(lerpRect(from, getFullScreenRect(), ease(t)));
            setOverlayLook(Math.min(t / GROW_APPEAR, 1), 1);
        } },
        { duration:0, update:() => {
            activateZone(zone);
            placePlayer(zone.spawn.add(new Vector3(0, PLACE_LIFT, 0)), zone.spawnYaw);
        } },
        { duration:HOLD_TIME, update:() => {} },
        { duration:FADE_TIME, update:t => setOverlayLook(1 - ease(t), 1 + (FADE_ZOOM - 1) * ease(t)) },
        { duration:0, update:() => {
            hideOverlay();
            setControls(true);
        } },
    );
}

// animation de quand on quitte la peinture 
function exitPainting():void {
    const name   = enteredFrame ?? frameRoots.keys().next().value!;
    const root   = frameRoots.get(name)!;
    const canvas = frameCanvases.get(name)!;
    setControls(false);

    showOverlay(frameImages.get(name)!);
    setOverlayRect(getFullScreenRect());
    setOverlayLook(0, FADE_ZOOM);
    let to:ScreenRect | null = null;
    steps.push(
        { duration:SHOW_TIME, update:t => setOverlayLook(ease(t), FADE_ZOOM + (1 - FADE_ZOOM) * ease(t)) },
        { duration:0, update:() => {
            activateZone(limboZone);
            placePlayer(getFrameFrontPosition(name, EXIT_DISTANCE).addInPlaceFromFloats(0, PLACE_LIFT, 0), root.rotation.y);
            enteredFrame = null;
        } },
        { duration:HOLD_TIME, update:() => {} },
        { duration:SHRINK_TIME, update:t => {
            to ??= getMeshScreenRect(canvas, playerCamera);
            setOverlayRect(lerpRect(getFullScreenRect(), to, ease(t)));
            setOverlayLook(t < 1 - SHRINK_DISAPPEAR ? 1 : (1 - t) / SHRINK_DISAPPEAR, 1);
        } },
        { duration:0, update:() => {
            hideOverlay();
            setControls(true);
        } },
    );
}

// le message pour te dire d'entrer
for( const [name, root] of frameRoots ) {
    interactions.set(`painting.enter.${name}`, {
        label      : "Entrer dans le tableau",
        priority   : PRIORITY,
        getDistance: () => activeZone === limboZone ? getApproachDistance(getFrameFrontPosition(name, 0), getFront(root)) : null,
        action     : () => enterPainting(name),
    });
}

// le message pour te dire de sortir
interactions.set('painting.exit', {
    label      : "Sortir du tableau",
    priority   : PRIORITY,
    getDistance: () => activeZone.exit?.isEnabled() ? getApproachDistance(activeZone.exit.getAbsolutePosition(), getFront(activeZone.exit)) : null,
    action     : exitPainting,
});

// le hook de la transition
hooksRenderLoop.set('painting.transition', (dt:number) => {
    const step = steps[0];
    if( !step ) return;
    stepTime += dt;
    const t = step.duration > 0 ? Math.min(stepTime / step.duration, 1) : 1;
    step.update(t);
    if( t >= 1 ) {
        steps.shift();
        stepTime = 0;
    }
});
