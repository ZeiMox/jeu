import { wagonHitbox, wagonRoot } from "../wagon.ts";
import { playerBody, playerOnBoard, playerReady, playerRoot, setOnBoard } from "../player.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";

///*
//    Détection de la collision entre le wagon et le joueur.
// */

if( wagonRoot && playerRoot ) {
    hooksRenderLoop.set('wagon.playerContact', () => {
        if( !playerReady || playerOnBoard ) return;

        if( playerBody.intersectsMesh(wagonHitbox, true) ) {
            setOnBoard();
            console.log('player on board');
        }
        else {
            console.log('player not on board');
        }
    });
}