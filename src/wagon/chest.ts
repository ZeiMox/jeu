import {ImportMeshAsync} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import {scene} from "./base.ts";
import {CHEST} from "./config.ts";

const { INITIAL_POS, INITIAL_ROTATION, INITIAL_SCALE, OPEN_ANIMATION_START, OPEN_ANIMATION_STOP } = CHEST;

const chest = await ImportMeshAsync("/chest.glb", scene);
console.log(chest)

export const chestRoot = chest.meshes[0];
chest.animationGroups.forEach(group => group.stop());
chestRoot.position = INITIAL_POS;
chestRoot.rotation = INITIAL_ROTATION;
chestRoot.scaling  = INITIAL_SCALE;

export function openChest() {
    chest.animationGroups
        .find(group => group.name === "Animation")
        ?.start(false, 1, OPEN_ANIMATION_START, OPEN_ANIMATION_STOP);
}