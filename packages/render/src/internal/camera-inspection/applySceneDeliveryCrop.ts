import type { IAutoMovieDeliveryCrop } from "@automovie/interface";
import type * as THREE from "three";

import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";
import { resolveSceneCrop } from "./resolveSceneCrop";

/** Apply a normalized delivery window to a perspective or parallel camera. */
export function applySceneDeliveryCrop(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  crop: IAutoMovieDeliveryCrop | undefined,
): void {
  const { crop: resolved, whole }: ReturnType<typeof resolveSceneCrop> = resolveSceneCrop(
    crop,
  );
  if (whole) camera.clearViewOffset();
  else {
    const fullWidth: number = isPerspectiveCamera(camera)
      ? camera.aspect
      : Math.abs((camera.right - camera.left) / (camera.top - camera.bottom));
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
