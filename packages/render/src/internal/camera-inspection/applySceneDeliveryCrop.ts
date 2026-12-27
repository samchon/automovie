import type { IAutoMovieDeliveryCrop } from "@automovie/interface";
import type * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";
import { resolveSceneCrop } from "./resolveSceneCrop";

/**
 * Apply a normalized delivery window to a perspective or parallel camera.
 *
 * A window that reaches past the gate is cut to it, and the camera carries the fault
 * `crop-past-gate`.
 */
export function applySceneDeliveryCrop(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  crop: IAutoMovieDeliveryCrop | undefined,
): void {
  const { crop: resolved, whole, past }: ReturnType<typeof resolveSceneCrop> = resolveSceneCrop(
    crop,
  );
  clearDrawFaults(camera, "crop-past-gate");
  if (past !== null)
    setDrawFault(camera, { code: "crop-past-gate", message: past });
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
