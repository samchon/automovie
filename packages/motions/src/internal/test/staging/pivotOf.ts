import { AutoMovieGeometryMath, AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";

const vertical = AutoMovieGeometryMath.prepareSwingTwistComponent({ x: 0, y: 1, z: 0 });

/** Signed degrees of a standing body's pivot about the vertical, independent of tilt. */
export function pivotOf(rotation: IAutoMovieQuaternion): number {
  const twist = vertical(rotation);
  assert.ok(twist !== null, "the standing body must have a defined vertical twist");
  return AutoMovieGeometryMath.degrees(AutoMovieGeometryRotationOperations.rotationVectorLog(twist).y);
}
