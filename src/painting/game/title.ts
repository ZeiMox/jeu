import { scene } from "../base.ts";
import { DEBUG } from "../config.ts";
import { lockPointer } from "../controls/mouse.ts";
import { setPlayerControls } from "../player.ts";
import { setHudVisible } from "../hud.ts";
import { setTitleReady, showTitleScreen } from "../screens.ts";
import { setInteractionsEnabled } from "./interactions.ts";

function startGame():void {
    setPlayerControls(true);
    setInteractionsEnabled(true);
    setHudVisible(true);
    lockPointer();
}
if( DEBUG.SKIP_TITLE ) startGame();
else {
    setPlayerControls(false);
    setInteractionsEnabled(false);
    showTitleScreen(startGame);
    scene.executeWhenReady(setTitleReady);
}
