import { type Color3, MeshBuilder, PointLight, StandardMaterial, type Vector3 } from "@babylonjs/core";
import { scene } from "../base.ts";
import { COLORS, SHARD } from "../config.ts";
import { hooksRenderLoop } from "../controls/refresh.ts";
import { collectColor, hasColor } from "../game/color_progress.ts";
import { getNearDistance, interactions } from "../game/interactions.ts";
import { activeZone, type Zone } from "./zone.ts";

const { SIZE, BOB, BOB_SPEED, SPIN_SPEED, GLOW, LIGHT_INTENSITY, LIGHT_RANGE, DISTANCE, HEIGHT_DIFF, PRIORITY } = SHARD;
let time = 0;

export function createColorShard(zone:Zone, position:Vector3, isAvailable:() => boolean = () => true):void {
    const name  = zone.name;
    const color:Color3 = COLORS.LIST.find(entry => entry.NAME === name)!.PAINT;

    //on crée le cristal qui brille de lui même
    const shard = MeshBuilder.CreatePolyhedron(`shard.${name}`, { type:1, size:SIZE }, scene);
    const material = new StandardMaterial(`shard.${name}.material`, scene);
    material.emissiveColor   = color.scale(GLOW);
    material.disableLighting = true;
    shard.material   = material;
    shard.position.copyFrom(position);
    shard.parent     = zone.root;
    shard.isPickable = false;

    // on projette la lumière du cristal sur une zone autour
    const light = new PointLight(`shard.${name}.light`, position.clone(), scene);
    light.diffuse   = color;
    light.specular  = color;
    light.intensity = LIGHT_INTENSITY;
    light.range     = LIGHT_RANGE;
    light.parent    = zone.root;

    // quand on le ramasse la couleur disparait
    const hide = () => {
        shard.setEnabled(false);
        light.setEnabled(false);
    };
    if( hasColor(name) ) hide();

    // animation du cristal seulement dans sa zone active
    hooksRenderLoop.set(`shard.${name}.float`, () => {
        if( activeZone !== zone || !shard.isEnabled() ) return;
        const available = isAvailable();
        shard.isVisible = available;
        light.intensity = available ? LIGHT_INTENSITY : 0;
        shard.rotation.y = time * SPIN_SPEED;
        shard.position.y = position.y + Math.sin(time * BOB_SPEED) * BOB;
    });

    // message pour ramasser le cristal quand il est visible
    interactions.set(`shard.${name}.pickup`, {
        label      : "Ramasser la couleur",
        priority   : PRIORITY,
        getDistance: () => activeZone === zone && shard.isEnabled() && isAvailable()
            ? getNearDistance(shard.getAbsolutePosition(), DISTANCE, HEIGHT_DIFF)
            : null,
        action     : () => {
            collectColor(name);
            hide();
        },
    });
}

hooksRenderLoop.set('shard.time', (dt:number) => {
    time += dt;
});
