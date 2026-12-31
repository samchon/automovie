import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClearanceConvex } from "./IClearanceConvex";

/**
 * Read how much is left from a point to the wall of a convex solid around it. Out of
 * it the number is negative, by the greatest length that stands out of one side.
 *
 * It takes a cylinder as it is and not by the prism around it.
 *
 * @param point The point in the frame of the solid's link.
 * @param out Receives the margin and the unit direction toward that wall.
 * @param radius The growth of the point when comparing it with another wall.
 * @param widerThan Stop at the first face that rules out improving this margin.
 */
export function readMargin(
  solid: IClearanceConvex["solid"],
  corners: IClearanceConvex["corners"],
  point: Float64Array,
  out: Float64Array,
  radius: number = 0,
  widerThan: number = -Infinity,
): number {
  const x: number = point[0]!, y: number = point[1]!, z: number = point[2]!;
  if (solid.kind === "box" || solid.kind === "hull") {
    out[0] = Infinity;
    const { faces } = corners;
    for (let face: number = 0; face < faces.length; face += 4) {
      const margin: number = faces[face +
        3]! -
        faces[face]! * x -
        faces[face +
        1]! * y -
        faces[face +
        2]! * z;
      if (margin - radius <= widerThan) return margin;
      if (margin >= out[0]!) continue;
      out[0] = margin;
      out.set(faces.subarray(face, face + 3), 1);
    }
    return out[0]!;
  }
  const { position, rotation } = solid.transform;
  const axis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    rotation,
    { x: 0, y: 1, z: 0 },
  );
  const px: number = x -
    position.x, py: number = y -
    position.y, pz: number = z -
    position.z;
  const along: number = px * axis.x + py * axis.y + pz * axis.z;
  const half: number = solid.kind === "sphere" ? 0 : solid.halfLength;
  const nearest: number = solid.kind === "cylinder"
    ? along
    : Math.max(-half, Math.min(half, along));
  const dx: number = px -
    nearest * axis.x, dy: number = py -
    nearest * axis.y, dz: number = pz -
    nearest * axis.z;
  const length: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
  out[0] = solid.radius - length;
  if (length > 0) out.set([dx / length, dy / length, dz / length], 1);
  else {
    // On the axis every side is as near, so any direction across it will do.
    const side: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      rotation,
      { x: 1, y: 0, z: 0 },
    );
    out.set([side.x, side.y, side.z], 1);
  }
  if (solid.kind === "cylinder" && half - Math.abs(along) < out[0]!) {
    const sign: number = along < 0 ? -1 : 1;
    out.set([
      half - Math.abs(along),
      sign * axis.x,
      sign * axis.y,
      sign * axis.z,
    ]);
  }
  return out[0]!;
}
