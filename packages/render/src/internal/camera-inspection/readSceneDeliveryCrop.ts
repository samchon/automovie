import { AutoMovieEngineProjection } from "@automovie/engine";
import type { IAutoMovieDeliveryCrop } from "@automovie/interface";
import type * as THREE from "three";

/**
 * Read the normalized delivery window currently installed on a perspective
 * camera. Disabled and whole-gate views return `undefined`; other view offsets
 * are normalized and resolved with the Engine's crop contract.
 */
export function readSceneDeliveryCrop(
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
