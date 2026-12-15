import { scene } from "../base.ts";
import { DEBUG } from "../config.ts";
import { lockPointer } from "../controls/mouse.ts";
import { setPlayerControls } from "../player.ts";
import { setHudVisible } from "../hud.ts";
import { setTitleReady, showTitleScreen } from "../screens.ts";
import { setInteractionsEnabled } from "./interactions.ts";

/*
    Lancement du jeu : l'écran titre cache la scène pendant la compilation des shaders, puis invite à cliquer ;
    le joueur ne peut rien faire avant. Le clic capture la souris et rend la main.
 */

/* DÉMARRAGE */
// Rend la main au joueur
function startGame():void {
    setPlayerControls(true);
    setInteractionsEnabled(true);
    setHudVisible(true);
    lockPointer();
}
// Écran titre (sauf en debug)
if( DEBUG.SKIP_TITLE ) startGame();
else {
    setPlayerControls(false);
    setInteractionsEnabled(false);
    showTitleScreen(startGame);
    scene.executeWhenReady(setTitleReady);
}
