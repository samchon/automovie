import type { IAutoMovieDeliveryCrop } from "@automovie/interface";
import type * as THREE from "three";

import { resolveSceneCrop } from "./resolveSceneCrop";

/** Apply a normalized delivery window to a perspective camera. */
export function applySceneDeliveryCrop(
  camera: THREE.PerspectiveCamera,
  crop: IAutoMovieDeliveryCrop | undefined,
): void {
  const { crop: resolved, whole }: ReturnType<typeof resolveSceneCrop> = resolveSceneCrop(
    crop,
  );
  if (whole) camera.clearViewOffset();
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
