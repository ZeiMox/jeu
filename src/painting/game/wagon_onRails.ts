import { hooksRenderLoop } from "../controls/refresh.ts";
import { DEBUG, MIST_WALL, WAGON } from "../config.ts";
import { getTrackPose, stops } from "../rails.ts";
import { wagonRoot, wagonWheels } from "../wagon.ts";
import { setMistWallZ } from "../mist_wall.ts";

/*
    Déplacement du wagon sur les rails, d'arrêt en arrêt.
    Quand le joueur monte, le wagon part (après une courte pause) vers l'arrêt suivant, s'il est débloqué :
    il accélère, roule, freine doucement et s'arrête. Il ne dépasse jamais le dernier arrêt débloqué.
    Le mur de brume recule devant lui à chaque départ : à pied, on ne rejoint jamais le tableau suivant.
 */

/* VARIABLES */
// Configurations
const { MAX_SPEED, ACCELERATION, DECELERATION, ARRIVAL_EPSILON, DEPART_DELAY, MAX_DT, WHEEL_RADIUS } = WAGON;
// États
let distance        = stops[0].distance; // Distance parcourue depuis le début du tracé
let speed           = 0;
let currentStop     = 0;                 // Arrêt où se trouve (ou d'où vient) le wagon
let targetStop      = 0;                 // Arrêt visé ; égal à currentStop quand le wagon est à l'arrêt
let unlockedStop    = 0;                 // Dernier arrêt atteignable
let departRequested = false;             // Le joueur vient de monter
let departTimer     = 0;

/* CONTRÔLES */
// Le wagon est-il à l'arrêt ?
export function isWagonStopped():boolean {
    return targetStop === currentStop;
}
// Au bout de la ligne : devant la porte, le wagon ne sert plus
export function isLastStop():boolean {
    return currentStop === stops.length - 1;
}
// L'arrêt suivant attend-il encore la couleur de ce tableau ?
export function isNextStopLocked():boolean {
    return !isLastStop() && currentStop >= unlockedStop;
}
// Arrêt où se trouve le wagon
export function getCurrentStop() {
    return stops[currentStop];
}
// Le joueur est monté : le wagon partira s'il le peut
export function requestDeparture():void {
    departRequested = true;
    departTimer     = 0;
}
// Le joueur est descendu
export function cancelDeparture():void {
    departRequested = false;
}
// Débloque un arrêt (et tous ceux d'avant)
export function unlockStop(index:number):void {
    unlockedStop = Math.max(unlockedStop, Math.min(index, stops.length - 1));
}

/* DÉPLACEMENT */
hooksRenderLoop.set('wagon.move', (rawDt:number) => {
    const dt = Math.min(rawDt, MAX_DT);

    // À l'arrêt : départ si le joueur est monté et que l'arrêt suivant est débloqué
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
    // En route : accélération, puis vitesse limitée par la distance de freinage restante
    else {
        const remaining = stops[targetStop].distance - distance;
        const brake     = Math.sqrt(2 * DECELERATION * Math.max(remaining, 0));
        const wanted    = Math.min(MAX_SPEED, brake);
        speed = speed < wanted ? Math.min(speed + ACCELERATION * dt, wanted) : wanted;
        const step = Math.min(speed * dt, remaining);
        distance += step;
        // Les roues tournent selon la distance parcourue
        for( const wheel of wagonWheels ) wheel.rotation.x += step / WHEEL_RADIUS;
        // Arrivée
        if( remaining - step <= ARRIVAL_EPSILON ) {
            distance    = stops[targetStop].distance;
            speed       = 0;
            currentStop = targetStop;
        }
    }

    // Placement du wagon sur le rail
    getTrackPose(distance, wagonRoot.position, wagonRoot.rotationQuaternion!);
});

/* DÉMARRAGE */
// Premier arrêt débloqué : le tableau 1 (tous en debug) ; la brume attend un peu après le départ
unlockStop(DEBUG.UNLOCK_ALL_STOPS ? stops.length - 1 : 1);
setMistWallZ(stops[0].position.z + MIST_WALL.MARGIN, true);
