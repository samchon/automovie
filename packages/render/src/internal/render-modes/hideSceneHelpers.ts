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
  const hidden: THREE.Object3D[] = [];
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (!isDrawn(object)) return;
    const marked: boolean = object.layers.test(helper);
    if (isMesh(object) && !marked) return;
    hidden.push(object);
    if (!marked && object.layers.mask !== 0)
      omitted.push(`${object.type} "${object.name}"`);
  });
  for (const object of hidden) object.visible = false;
  return {
    omitted,
    restore: (): void => {
      for (const object of hidden) object.visible = true;
    },
  };
}
