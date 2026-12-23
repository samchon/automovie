import * as THREE from "three";

import { isDrawn } from "../three-kinds/isDrawn";
import { isMesh } from "../three-kinds/isMesh";
import { SCENE_HELPER_LAYER } from "./SCENE_HELPER_LAYER";

/**
 * Hide the marked helpers of a scene for a guide pass, and return the call that
 * shows them again.
 *
 * A guide pass draws everything else the beauty picture draws. Its materials
 * fill triangles, so a point cloud, a line or a sprite that is not marked and
 * would be drawn cannot appear in it. The pass refuses that scene by name
 * instead of delivering a guide that lacks a part of the picture.
 */
export function hideSceneHelpers(scene: THREE.Scene): () => void {
  const helper: THREE.Layers = new THREE.Layers();
  helper.set(SCENE_HELPER_LAYER);
  const hidden: THREE.Object3D[] = [];
  scene.traverse((object: THREE.Object3D): void => {
    if (object.visible && isDrawn(object) && object.layers.test(helper))
      hidden.push(object);
  });
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (
      isDrawn(object) &&
      !isMesh(object) &&
      object.layers.mask !== 0 &&
      !object.layers.test(helper)
    )
      throw new Error(
        `A guide pass cannot draw the ${object.type} "${object.name}": build it as a mesh or as instances, or mark it as a helper with AutoMovieRenderSceneRenderMode.markHelper.`,
      );
  });
  for (const object of hidden) object.visible = false;
  return (): void => {
    for (const object of hidden) object.visible = true;
  };
}
