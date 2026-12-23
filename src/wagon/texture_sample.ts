import { MeshBuilder, StandardMaterial, Texture, Vector4 } from "@babylonjs/core";
import { scene } from "./base.ts";
import { TEXTURE_SAMPLE, WAGON } from "./config.ts";

const { TEXTURE_URL, SIZE, OFFSET, ROTATION_Y } = TEXTURE_SAMPLE;

const uvTexture = new Texture(TEXTURE_URL, scene);

const uvMaterial = new StandardMaterial("M_TextureSample", scene);
uvMaterial.diffuseTexture = uvTexture;

const cell = (col:number, row:number) => new Vector4(col / 4, row / 3, (col + 1) / 4, (row + 1) / 3);
const faceUV = [
    cell(3, 1),
    cell(1, 1),
    cell(2, 1),
    cell(0, 1),
    cell(1, 2),
    cell(1, 0),
];

export const textureCube = MeshBuilder.CreateBox("textureSample.cube", { size: SIZE, faceUV }, scene);
textureCube.material     = uvMaterial;

textureCube.position   = WAGON.INITIAL_POS.add(OFFSET);
textureCube.rotation.y = ROTATION_Y;
