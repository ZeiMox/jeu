import { DOOR, ENDING } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { cameraPivot, getPlayerPosition, playerRoot, setPlayerControls } from "../player.ts";
import { isDoorOpen } from "../door.ts";
import { setHudVisible } from "../hud.ts";
import { setWhiteFade, showEndScreen } from "../screens.ts";
import { setInteractionsEnabled } from "./interactions.ts";

const { TRIGGER_DISTANCE, WALK_SPEED, TURN_SPEED, FADE_TIME, SCREEN_DELAY } = ENDING;
const { Z } = DOOR;
let ending  = false;
let elapsed = 0; 
let screenShown = false;
// on déclenche la fin du jeu
function startEnding():void {
    ending = true;
    playerRoot.rotation.y = Math.atan2(Math.sin(playerRoot.rotation.y), Math.cos(playerRoot.rotation.y));
    setPlayerControls(false);
    setInteractionsEnabled(false);
    setHudVisible(false);
}
// on fait avancer le joueur tout seul en faisait l'écran de fin apparaître
hooksRenderLoop.set('ending.update', (dt:number) => {
    if( !ending ) {
        if( isDoorOpen() && getPlayerPosition().z > Z + TRIGGER_DISTANCE ) startEnding();
        return;
    }
    elapsed += dt;
    const turn = TURN_SPEED * dt;
    playerRoot.rotation.y -= Math.sign(playerRoot.rotation.y) * Math.min(Math.abs(playerRoot.rotation.y), turn);
    cameraPivot.rotation.x -= Math.sign(cameraPivot.rotation.x) * Math.min(Math.abs(cameraPivot.rotation.x), turn);
    playerRoot.position.z += WALK_SPEED * dt;
    setWhiteFade(Math.min(elapsed / FADE_TIME, 1));
    if( !screenShown && elapsed >= FADE_TIME + SCREEN_DELAY ) {
        screenShown = true;
        document.exitPointerLock();
        showEndScreen();
    }
});
