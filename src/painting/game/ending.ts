import { DOOR, ENDING } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { cameraPivot, getPlayerPosition, playerRoot, setPlayerControls } from "../player.ts";
import { isDoorOpen } from "../door.ts";
import { setHudVisible } from "../hud.ts";
import { setWhiteFade, showEndScreen } from "../screens.ts";
import { setInteractionsEnabled } from "./interactions.ts";

/*
    Fin du jeu : une fois la porte franchie, le joueur ne contrôle plus rien. Il se tourne vers la lumière
    et avance seul vers elle ; tout se fond dans le blanc, puis l'écran de fin apparaît.
 */

/* VARIABLES */
// Configurations
const { TRIGGER_DISTANCE, WALK_SPEED, TURN_SPEED, FADE_TIME, SCREEN_DELAY } = ENDING;
const { Z } = DOOR;
// États
let ending  = false;
let elapsed = 0;
let screenShown = false;

/* DÉCLENCHEMENT */
// La porte est ouverte et le joueur est passé de l'autre côté
function startEnding():void {
    ending = true;
    // Regard ramené entre -π et π : il se tournera vers la lumière par le plus court chemin
    playerRoot.rotation.y = Math.atan2(Math.sin(playerRoot.rotation.y), Math.cos(playerRoot.rotation.y));
    setPlayerControls(false);
    setInteractionsEnabled(false);
    setHudVisible(false);
}

/* MISE À JOUR */
hooksRenderLoop.set('ending.update', (dt:number) => {
    if( !ending ) {
        if( isDoorOpen() && getPlayerPosition().z > Z + TRIGGER_DISTANCE ) startEnding();
        return;
    }
    elapsed += dt;
    // Le regard se tourne vers la lumière (droit devant, +Z, horizontal)
    const turn = TURN_SPEED * dt;
    playerRoot.rotation.y -= Math.sign(playerRoot.rotation.y) * Math.min(Math.abs(playerRoot.rotation.y), turn);
    cameraPivot.rotation.x -= Math.sign(cameraPivot.rotation.x) * Math.min(Math.abs(cameraPivot.rotation.x), turn);
    // Il avance seul vers elle
    playerRoot.position.z += WALK_SPEED * dt;
    // Fondu au blanc, puis écran de fin
    setWhiteFade(Math.min(elapsed / FADE_TIME, 1));
    if( !screenShown && elapsed >= FADE_TIME + SCREEN_DELAY ) {
        screenShown = true;
        document.exitPointerLock();
        showEndScreen();
    }
});
