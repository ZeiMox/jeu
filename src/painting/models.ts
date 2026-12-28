import { type AnimationGroup, type AssetContainer, LoadAssetContainerAsync, TransformNode, Vector3 } from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import { scene } from "./base.ts";

//on copie le modèle
export type ModelCopy = {
    root      : TransformNode,
    animations: AnimationGroup[],
};

//on charge le model sans l'afficher
export function loadModel(url:string):Promise<AssetContainer> {
    return LoadAssetContainerAsync(url, scene);
}
export function createModelCopy(container:AssetContainer, name:string, size:number, parent:TransformNode, rotation:Vector3 = Vector3.Zero()):ModelCopy {
    const root = new TransformNode(`${name}.root`, scene);
    root.parent = parent;
    const entries = container.instantiateModelsToScene(sourceName => `${name}.${sourceName}`, false);
    const model = new TransformNode(`${name}.model`, scene);
    model.parent = root;
    model.rotation.copyFrom(rotation);
    for( const node of entries.rootNodes ) node.parent = model;
    //on met à jour les positions
    model.computeWorldMatrix(true);
    const meshes = model.getChildMeshes(false);
    for( const mesh of meshes ) {
        mesh.computeWorldMatrix(true);
        mesh.isPickable = false;
    }
    //mesure la boite qui entoure le modèle puis on ajuste la taille
    const { min, max } = model.getHierarchyBoundingVectors(true);
    const extent = max.subtract(min);
    const scale = size / Math.max(extent.x, extent.y, extent.z);
    model.scaling.setAll(scale);
    model.position.copyFrom(min.add(max).scaleInPlace(-scale / 2));
    return { root, animations:entries.animationGroups };
}
