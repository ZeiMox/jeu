import { MeshBuilder, PBRMaterial, Texture } from "@babylonjs/core";
import { scene } from "./base.ts";
import { PLAYER, TEXTURE_PLUS, WAGON } from "./config.ts";

const { TEXTURES_PATH, SIZE_RATIO, OFFSET, ROTATION_Y } = TEXTURE_PLUS;
const SIZE = PLAYER.HEIGHT * SIZE_RATIO;

function loadTexture(name:string) {
    return new Texture(`${TEXTURES_PATH}/${name}.png`, scene);
}

const material                      = new PBRMaterial("M_TexturePlus", scene);
material.metallic                   = 0;
material.albedoTexture              = loadTexture("diffuse");
material.metallicReflectanceTexture = loadTexture("specular");
material.microSurfaceTexture        = loadTexture("roughness");
material.roughness                  = 1;
material.metallicTexture            = loadTexture("metallic");
material.metallic                   = 1;
material.bumpTexture                = loadTexture("normal");

export const texturePlusCube = MeshBuilder.CreateBox("texturePlus.cube", { size: SIZE }, scene);
texturePlusCube.material = material;

texturePlusCube.position   = WAGON.INITIAL_POS.add(OFFSET);
texturePlusCube.position.y = WAGON.INITIAL_POS.y + SIZE / 2;
texturePlusCube.rotation.y = ROTATION_Y;
