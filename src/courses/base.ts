import { MeshBuilder, Vector3 } from "@babylonjs/core";
import { scene } from "./init";

export const base = MeshBuilder.CreateBox("box", { size:1 }, scene);

export const ground = MeshBuilder.CreateGround("ground", { width:10, height:16 }, scene);
ground.position = new Vector3(0, -2, 0);

export const boxX = MeshBuilder.CreateBox("box-x", { size:.2 }, scene);
boxX.position = new Vector3(1, 0, 0);
export const boxY = MeshBuilder.CreateBox("box-y", { size:.2 }, scene);
boxY.position = new Vector3(0, 1, 0);
export const boxZ = MeshBuilder.CreateBox("box-z", { size:.2 }, scene);
boxZ.position = new Vector3(0, 0, 1);
