import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix3,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Turn a camera direction, such as the `front` of a subject.
 *
 * @param rotation Rotation from the subject's frame to the camera's.
 * @param degrees `yaw` turns the subject about its upward direction,
 *   counterclockwise seen from above. `pitch` lowers the camera's gaze and
 *   `roll` turns the photo clockwise.
 * @param up The subject's upward direction, Y unless stated.
 */
export function turnPhotoView(
  rotation: readonly number[],
  degrees: { yaw?: number; pitch?: number; roll?: number },
  up: Readonly<AutoMovieVector3Tuple> = [0, 1, 0],
): number[] {
  const { yaw = 0, pitch = 0, roll = 0 } = degrees;
  const turned: number[] = AutoMovieGeometryMatrix3.multiply(
    AutoMovieGeometryMatrix3.multiply(
      turn([0, 0, 1], roll),
      turn([1, 0, 0], pitch),
    ),
    AutoMovieGeometryMatrix3.multiply(rotation, turn(up, yaw)),
  );
  // Remove what the products rounded.
  const right: AutoMovieVector3Tuple = unit(turned.slice(0, 3));
  const lower: number[] = turned.slice(3, 6);
  const along: number = AutoMovieGeometrySolidVector.dot(
    right,
    lower as AutoMovieVector3Tuple,
  );
  const down: AutoMovieVector3Tuple = unit(
    lower.map((value: number, i: number): number => value - along * right[i]!),
  );
  return [
    ...right,
    ...down,
    ...AutoMovieGeometrySolidVector.cross(right, down),
  ];
}

/** Rotation about a unit axis. */
function turn(
  [x, y, z]: Readonly<AutoMovieVector3Tuple>,
  degrees: number,
): number[] {
  const angle: number = (degrees * Math.PI) / 180;
  const c: number = AutoMovieGeometryMath.cos(angle),
    s: number = AutoMovieGeometryMath.sin(angle),
    v: number = 1 - c;
  return [
    c + x * x * v,
    x * y * v - z * s,
    x * z * v + y * s,
    y * x * v + z * s,
    c + y * y * v,
    y * z * v - x * s,
    z * x * v - y * s,
    z * y * v + x * s,
    c + z * z * v,
  ];
}

function unit(vector: readonly number[]): AutoMovieVector3Tuple {
  const length: number = AutoMovieGeometryMath.hypot(
    vector[0]!,
    vector[1]!,
    vector[2]!,
  );
  return vector.map(
    (value: number): number => value / length,
  ) as AutoMovieVector3Tuple;
}
