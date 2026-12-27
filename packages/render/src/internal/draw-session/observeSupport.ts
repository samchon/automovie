import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";
import { PLACED_FRAME_TOLERANCE } from "../collision-inspection/PLACED_FRAME_TOLERANCE";
import { readNativeRigidFrame } from "../collision-inspection/readNativeRigidFrame";
import type { ITrailSupport } from "../diagnostic-overlays/ITrailSupport";
import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { pointOf } from "./pointOf";
import { readPlacedMatrix } from "./readPlacedMatrix";

/** Read one author-bound socket and its displayed support frame from the same pose. */
export function observeSupport(
  scene: THREE.Scene,
  binding: IAutoMovieRenderMotionTrailSource.ISupport,
): ITrailSupport {
  const socket = readPlacedMatrix(scene, binding.socket);
  const frame = readNativeRigidFrame(
    readPlacedMatrix(scene, binding.support),
    PLACED_FRAME_TOLERANCE,
  );
  if (socket === undefined || frame === undefined) return { success: false };
  const { anchor } = binding;
  const local: THREE.Vector3 = new THREE.Vector3()
    .setFromMatrixPosition(socket)
    .sub(frame.position)
    .applyQuaternion(new THREE.Quaternion().copy(frame.rotation).normalize().invert());
  return {
    success: true,
    path: readRenderInspectionEntityPath({
      root: scene,
      object: binding.support,
    }),
    local: pointOf(local),
    gap: local.y - anchor.y,
    slip: AutoMovieGeometryMath.hypot(local.x - anchor.x, local.z - anchor.z),
  };
}
