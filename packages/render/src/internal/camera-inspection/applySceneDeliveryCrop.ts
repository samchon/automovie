import { AutoMovieEngineProjection } from "@automovie/engine";
import type { IAutoMovieDeliveryCrop } from "@automovie/interface";
import type * as THREE from "three";

/** Apply a normalized delivery window to a perspective camera. */
export function applySceneDeliveryCrop(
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
