import { door, doorRoot } from "../door.ts";
import { playerBody, playerOnBoard, playerReady, playerRoot } from "../player.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";

/*
    Gestion de la collision entre la porte et le joueur.
 */

if( doorRoot && playerRoot ) {
    hooksRenderLoop.set('door.playerContact', () => {
        if( !playerReady || !playerOnBoard ) return;

        door.computeWorldMatrix(true);
        playerBody.computeWorldMatrix(true);

        if(playerBody.intersectsMesh(door, true)) {
            window.location.reload();
        }
    });
}