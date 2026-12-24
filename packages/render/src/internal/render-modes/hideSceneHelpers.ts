import * as THREE from "three";

import { isDrawn } from "../three-kinds/isDrawn";
import { isMesh } from "../three-kinds/isMesh";
import type { IHiddenSceneHelpers } from "./IHiddenSceneHelpers";
import { SCENE_HELPER_LAYER } from "./SCENE_HELPER_LAYER";

/**
 * Hide what a guide pass does not draw, and name what it should have drawn.
 *
 * A guide pass draws every mesh and instance of the beauty picture and leaves
 * out the marked helpers. Its materials fill triangles, so it also leaves out a
 * point cloud, a line or a sprite. One without a helper mark is part of the
 * picture that the guide lacks, so its name is returned for the caller.
 */
export function hideSceneHelpers(scene: THREE.Scene): IHiddenSceneHelpers {
  const helper: THREE.Layers = new THREE.Layers();
  helper.set(SCENE_HELPER_LAYER);
  const omitted: string[] = [];
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (
      isDrawn(object) &&
      !isMesh(object) &&
      object.layers.mask !== 0 &&
      !object.layers.test(helper)
    )
      omitted.push(`${object.type} "${object.name}"`);
  });
  const hidden: THREE.Object3D[] = [];
  scene.traverse((object: THREE.Object3D): void => {
    if (
      object.visible &&
      isDrawn(object) &&
      (!isMesh(object) || object.layers.test(helper))
    )
      hidden.push(object);
  });
  for (const object of hidden) object.visible = false;
  return {
    omitted,
    restore: (): void => {
      for (const object of hidden) object.visible = true;
    },
  };
}
