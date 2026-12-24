import type { IAutoMovieDeliveryCrop } from "@automovie/interface";
import type * as THREE from "three";

import { applySceneDeliveryCrop } from "../../internal/camera-inspection/applySceneDeliveryCrop";
import { readSceneDeliveryCrop } from "../../internal/camera-inspection/readSceneDeliveryCrop";

/** Public camera operations for the normalized delivery window. */
export namespace AutoMovieRenderSceneDeliveryCrop {
  /** Apply a normalized delivery window to a perspective or parallel camera. */
  export function apply(
    camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
    crop: IAutoMovieDeliveryCrop | undefined,
  ): void {
    applySceneDeliveryCrop(camera, crop);
  }

  /**
   * Read the normalized delivery window currently installed on a perspective or
   * parallel camera. Disabled and whole-gate views return `undefined`; other view offsets
   * are normalized and resolved with the Engine's crop contract.
   */
  export function read(
    camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  ): IAutoMovieDeliveryCrop | undefined {
    return readSceneDeliveryCrop(camera);
  }
}
