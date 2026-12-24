import type * as THREE from "three";

import { DEPTH_OFFSET_KEY } from "../../internal/render-order/DEPTH_OFFSET_KEY";
import { sortTransparentByDepth as sortTransparentByDepthInternal } from "../../internal/render-order/sortTransparentByDepth";

/** The order in which a renderer draws the transparent things of a scene. */
export namespace AutoMovieRenderSceneOrder {
  /**
   * Let a renderer draw transparent objects from far to near, each at the depth
   * of the centre of its bounding sphere plus its offset.
   *
   * The draw page and the viewer call it on their renderers. A host that draws
   * a scene with a renderer of its own calls it once.
   */
  export function sortByDepth(
    renderer: Pick<THREE.WebGLRenderer, "render" | "setTransparentSort">,
  ): void {
    sortTransparentByDepthInternal(renderer);
  }

  /**
   * Order a transparent object as if it lay some metres farther away, or nearer
   * by a negative number. Large objects that overlap in depth, such as a pool's
   * water and the glass wall around it, may need it.
   */
  export function setDepthOffset(object: THREE.Object3D, metres: number): void {
    object.userData[DEPTH_OFFSET_KEY] = metres;
  }
}
