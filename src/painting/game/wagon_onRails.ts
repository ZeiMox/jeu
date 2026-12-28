import { hooksRenderLoop } from "../controls/refresh.ts";
import { DEBUG, MIST_WALL, WAGON } from "../config.ts";
import { getTrackPose, stops } from "../rails.ts";
import { wagonRoot, wagonWheels } from "../wagon.ts";
import { setMistWallZ } from "../mist_wall.ts";

// configuration du wagon
const { MAX_SPEED, ACCELERATION, DECELERATION, ARRIVAL_EPSILON, DEPART_DELAY, MAX_DT, WHEEL_RADIUS } = WAGON;
let distance        = stops[0].distance;
let speed           = 0;
let currentStop     = 0;
let targetStop      = 0;
let unlockedStop    = 0;
let departRequested = false;
let departTimer     = 0;

// on définit les différents cas de figure
export function isWagonStopped():boolean {
    return targetStop === currentStop;
}
export function isLastStop():boolean {
    return currentStop === stops.length - 1;
}
export function isNextStopLocked():boolean {
    return !isLastStop() && currentStop >= unlockedStop;
}
export function getCurrentStop() {
    return stops[currentStop];
}
export function requestDeparture():void {
    departRequested = true;
    departTimer     = 0;
}
export function cancelDeparture():void {
    departRequested = false;
}
export function unlockStop(index:number):void {
    unlockedStop = Math.max(unlockedStop, Math.min(index, stops.length - 1));
}

hooksRenderLoop.set('wagon.move', (rawDt:number) => {
    const dt = Math.min(rawDt, MAX_DT);
// on fait le chemin automatique du wagon 
    if( isWagonStopped() ) {
        if( departRequested && currentStop < unlockedStop ) {
            departTimer += dt;
            if( departTimer >= DEPART_DELAY ) {
                targetStop      = currentStop + 1;
                departRequested = false;
                setMistWallZ(stops[targetStop].position.z + MIST_WALL.MARGIN);
            }
        }
    }
    else {
        const remaining = stops[targetStop].distance - distance;
        const brake     = Math.sqrt(2 * DECELERATION * Math.max(remaining, 0));
        const wanted    = Math.min(MAX_SPEED, brake);
        speed = speed < wanted ? Math.min(speed + ACCELERATION * dt, wanted) : wanted;
        const step = Math.min(speed * dt, remaining);
        distance += step;
        for( const wheel of wagonWheels ) wheel.rotation.x += step / WHEEL_RADIUS;
        if( remaining - step <= ARRIVAL_EPSILON ) {
            distance    = stops[targetStop].distance;
            speed       = 0;
            currentStop = targetStop;
        }
    }

    getTrackPose(distance, wagonRoot.position, wagonRoot.rotationQuaternion!);
});

unlockStop(DEBUG.UNLOCK_ALL_STOPS ? stops.length - 1 : 1);
setMistWallZ(stops[0].position.z + MIST_WALL.MARGIN, true);
