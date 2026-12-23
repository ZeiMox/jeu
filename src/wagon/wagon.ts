import { TransformNode, MeshBuilder, Mesh } from "@babylonjs/core";
import { WAGON } from "./config.ts";
import { scene } from "./base.ts";

const { WIDTH, HEIGHT, DEPTH, THICKNESS, INITIAL_POS } = WAGON;

export const wagonRoot = new TransformNode("wagon.root", scene);
wagonRoot.position = INITIAL_POS;

const wagonGround = MeshBuilder.CreateBox("wagon.ground", { width:WIDTH, height:THICKNESS, depth:DEPTH }, scene);
wagonGround.position.y += THICKNESS / 2;
const wagonFront = MeshBuilder.CreateBox("wagon.front", { width:WIDTH, height:HEIGHT, depth:THICKNESS }, scene);
wagonFront.position.z += -DEPTH / 2 + THICKNESS/2;
wagonFront.position.y += HEIGHT / 2;
const wagonBack = MeshBuilder.CreateBox("wagon.back", { width:WIDTH, height:HEIGHT, depth:THICKNESS }, scene);
wagonBack.position.z += DEPTH / 2 - THICKNESS/2;
wagonBack.position.y += HEIGHT / 2;
const wagonLeft = MeshBuilder.CreateBox("wagon.left", { width:THICKNESS, height:HEIGHT, depth:DEPTH }, scene);
wagonLeft.position.x += -WIDTH / 2 + THICKNESS/2;
wagonLeft.position.y += HEIGHT / 2;
const wagonRight = MeshBuilder.CreateBox("wagon.right", { width:THICKNESS, height:HEIGHT, depth:DEPTH }, scene);
wagonRight.position.x += WIDTH / 2 - THICKNESS/2;
wagonRight.position.y += HEIGHT / 2;
const wagon  = Mesh.MergeMeshes([wagonGround, wagonFront, wagonLeft, wagonBack, wagonRight], true)!;
wagon.name   = "wagon";
wagon.parent = wagonRoot;

export const wagonHitbox      = MeshBuilder.CreateBox("wagon.hitbox", { width:WIDTH, height:HEIGHT, depth:DEPTH }, scene);
wagonHitbox.position.y = HEIGHT / 2;
wagonHitbox.isVisible  = false;
wagonHitbox.parent     = wagonRoot;