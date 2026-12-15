import { hooksRenderLoop } from "../controls/refresh.ts";
import { playerOnBoard, setOutBoard } from "../player.ts";
import { startParticles, stopParticles } from "../particles.ts";
import { TRACK_PATH, WAGON } from "../config.ts";
import { wagonRoot } from "../wagon.ts";
import { Path3D } from "@babylonjs/core";
import { openChest } from "../chest.ts";

/*
    Faire avancer le wagon le long des rails, de manière progressive.
 */

const track       = new Path3D(TRACK_PATH);
const trackLength = track.length();

let wagonProgression = 0;
hooksRenderLoop.set('wagon.move', (dt:number) => {
    if( !playerOnBoard ) {
        stopParticles();
        return;
    }
    startParticles();

    wagonProgression = Math.min(wagonProgression + (WAGON.SPEED * dt) / trackLength, 1);

    const pos = track.getPointAt(wagonProgression);
    wagonRoot.position.copyFrom(pos);
    wagonRoot.lookAt(pos.add(track.getTangentAt(wagonProgression)));

    if(wagonProgression >= 1 ) {
        setOutBoard();
        openChest();
    }
});