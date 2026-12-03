import { AutoMovieEngineProjection } from "@automovie/engine";
import type { IAutoMovieDeliveryCrop } from "@automovie/interface";
import type * as THREE from "three";

/** Public camera operations for the normalized delivery window. */
export namespace AutoMovieRenderSceneDeliveryCrop {
  /** Apply a normalized delivery window to a perspective camera. */
  export function apply(
    camera: THREE.PerspectiveCamera,
    crop: IAutoMovieDeliveryCrop | undefined,
  ): void {
    const resolved: IAutoMovieDeliveryCrop =
      AutoMovieEngineProjection.resolveAutoMovieDeliveryCrop(crop);
    if (
      resolved.left === 0 &&
      resolved.top === 0 &&
      resolved.right === 1 &&
      resolved.bottom === 1
    )
      camera.clearViewOffset();
    else {
      const fullWidth: number = camera.aspect;
      camera.setViewOffset(
        fullWidth,
        1,
        resolved.left * fullWidth,
        resolved.top,
        (resolved.right - resolved.left) * fullWidth,
        resolved.bottom - resolved.top,
      );
    }
    camera.updateProjectionMatrix();
  }

  /**
   * Read the normalized delivery window currently installed on a perspective
   * camera. Disabled and whole-gate views return `undefined`; other view offsets
   * are normalized and resolved with the Engine's crop contract.
   */
  export function read(
    camera: THREE.PerspectiveCamera,
  ): IAutoMovieDeliveryCrop | undefined {
    const view: THREE.PerspectiveCamera["view"] = camera.view;
    if (view === null || view.enabled === false) return undefined;
    const crop: IAutoMovieDeliveryCrop =
      AutoMovieEngineProjection.resolveAutoMovieDeliveryCrop({
        left: view.offsetX / view.fullWidth,
        top: view.offsetY / view.fullHeight,
        right: (view.offsetX + view.width) / view.fullWidth,
        bottom: (view.offsetY + view.height) / view.fullHeight,
      });
    return crop.left === 0 &&
      crop.top === 0 &&
      crop.right === 1 &&
      crop.bottom === 1
      ? undefined
      : crop;
  }
}
