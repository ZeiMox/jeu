import { type AnimationGroup, type AssetContainer, LoadAssetContainerAsync, TransformNode, Vector3 } from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import { scene } from "./base.ts";

/*
    Outil commun aux modèles GLB importés : charger un fichier une seule fois, puis en créer des copies
    (chacune avec ses propres animations), ramenées à une taille donnée et centrées sur leur pivot.
 */

/* TYPES */
export type ModelCopy = {
    root      : TransformNode,    // Pivot de la copie : c'est lui qu'on déplace et qu'on tourne
    animations: AnimationGroup[], // Animations propres à cette copie
};

/* CHARGEMENT */
// Charge un GLB dans un conteneur (rien n'est encore ajouté à la scène)
export function loadModel(url:string):Promise<AssetContainer> {
    return LoadAssetContainerAsync(url, scene);
}

/* COPIES */
// Crée une copie du modèle sous parent, dont la plus grande dimension vaut size.
// rotation corrige l'orientation d'import (le modèle doit regarder vers +Z, le haut vers +Y).
export function createModelCopy(container:AssetContainer, name:string, size:number, parent:TransformNode, rotation:Vector3 = Vector3.Zero()):ModelCopy {
    const root = new TransformNode(`${name}.root`, scene);
    root.parent = parent;
    // Copie du modèle (meshes, squelettes, animations), rattachée à un nœud intermédiaire
    const entries = container.instantiateModelsToScene(sourceName => `${name}.${sourceName}`, false);
    const model = new TransformNode(`${name}.model`, scene);
    model.parent = root;
    model.rotation.copyFrom(rotation);
    for( const node of entries.rootNodes ) node.parent = model;
    // Taille et centrage : on mesure la copie telle qu'elle est importée
    model.computeWorldMatrix(true);
    const meshes = model.getChildMeshes(false);
    for( const mesh of meshes ) {
        mesh.computeWorldMatrix(true);
        mesh.isPickable = false; // Décor : ne gêne ni la visée ni les clics
    }
    const { min, max } = model.getHierarchyBoundingVectors(true);
    const extent = max.subtract(min);
    const scale = size / Math.max(extent.x, extent.y, extent.z);
    model.scaling.setAll(scale);
    model.position.copyFrom(min.add(max).scaleInPlace(-scale / 2));
    return { root, animations:entries.animationGroups };
}
