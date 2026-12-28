import { scene } from "../base.ts";
import { DEBUG } from "../config.ts";
import { lockPointer } from "../controls/mouse.ts";
import { setPlayerControls } from "../player.ts";
import { setHudVisible } from "../hud.ts";
import { setTitleReady, showTitleScreen } from "../screens.ts";
import { setInteractionsEnabled } from "./interactions.ts";

// on lance la partie et donne la main au joueur
function startGame():void {
    setPlayerControls(true);
    setInteractionsEnabled(true);
    setHudVisible(true);
    lockPointer();
}
if( DEBUG.SKIP_TITLE ) startGame(); //on gère les bug
else {
    setPlayerControls(false);
    setInteractionsEnabled(false);
    showTitleScreen(startGame);
    scene.executeWhenReady(setTitleReady);
}
