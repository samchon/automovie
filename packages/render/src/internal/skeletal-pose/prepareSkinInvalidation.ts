import type * as THREE from "three";

import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";
import { SKIN_INVALIDATION } from "./SKIN_INVALIDATION";

/**
 * Return what invalidates the deformation and bounds of the skinned meshes
 * under an object after each change of its pose.
 *
 * The object keeps one list for every caller. It is made here and again only at
 * the first change after something was hung under the object or taken off, which
 * three.js reports at the parent. Bounds of foreign Three.js skins are cleared
 * for recomputation on their next read.
 */
export function prepareSkinInvalidation(
  root: THREE.Object3D & { [SKIN_INVALIDATION]?: () => void },
): () => void {
  return (root[SKIN_INVALIDATION] ??= listSkins(root));
}

function listSkins(root: THREE.Object3D): () => void {
  let posed: PosedSkinnedMesh[] = [];
  let foreign: THREE.SkinnedMesh[] = [];
  let listed: boolean;
  function change(): void {
    listed = false;
  }
  function detach({ child }: { readonly child: THREE.Object3D }): void {
    child.traverse((object): void => {
      object.removeEventListener("childadded", change);
      object.removeEventListener("childremoved", detach);
    });
    change();
  }
  function list(): void {
    posed = [];
    foreign = [];
    root.traverse((object: THREE.Object3D): void => {
      // A listener that an object already has is not added twice.
      object.addEventListener("childadded", change);
      object.addEventListener("childremoved", detach);
      if (isAutoMovieSkinnedMesh(object)) posed.push(object);
      else if (isSkinnedMesh(object)) foreign.push(object);
    });
    listed = true;
  }
  list();
  return (): void => {
    if (!listed) list();
    for (const mesh of posed) mesh.invalidatePose();
    for (const mesh of foreign) PosedSkinnedMesh.clearBounds(mesh);
  };
}
