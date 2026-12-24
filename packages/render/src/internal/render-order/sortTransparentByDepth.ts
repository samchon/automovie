import type * as THREE from "three";

import { readDepthOffset } from "./readDepthOffset";

/**
 * Let a renderer draw transparent objects from far to near, each at the depth of
 * the centre of its bounding sphere plus its own offset in metres.
 *
 * It is the order of three.js with the offset added. three.js hands the sort a
 * projected depth that grows evenly with the distance, by the third diagonal
 * element of the camera's projection for each metre, so the offset is measured
 * in that unit.
 *
 * @reference Godot Engine, `scene/3d/visual_instance_3d.cpp` at `7c97c297`,
 * `set_sorting_offset`: an offset in metres to the sorting depth. MIT; the idea
 * is taken, no code.
 */
export function sortTransparentByDepth(
  renderer: Pick<THREE.WebGLRenderer, "render" | "setTransparentSort">,
): void {
  const draw: THREE.WebGLRenderer["render"] = renderer.render;
  let perMetre: number = 0;
  function depth({ z, object }: THREE.RenderItem): number {
    return z + readDepthOffset(object) * perMetre;
  }
  renderer.setTransparentSort(
    (a: THREE.RenderItem, b: THREE.RenderItem): number =>
      a.groupOrder - b.groupOrder ||
      a.renderOrder - b.renderOrder ||
      depth(b) - depth(a) ||
      a.id - b.id,
  );
  // The sort is not told the camera of its draw.
  renderer.render = (scene: THREE.Object3D, camera: THREE.Camera): void => {
    const outer: number = perMetre;
    perMetre = Math.abs(camera.projectionMatrix.elements[10]!);
    try {
      draw.call(renderer, scene, camera);
    } finally {
      perMetre = outer;
    }
  };
}
