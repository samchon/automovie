import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Apply the same left SO(3) increment to each row-major rotation column. The
 * angular increment is in radians and the callers own translation.
 */
export function rotateRecoveryCameraFrame(
  frame: readonly number[],
  step: readonly number[],
): number[] {
  const radians: number = AutoMovieGeometryMath.hypot(
    step[0]!,
    step[1]!,
    step[2]!,
  );
  // A finite angle past MAX_VALUE / 180 overflows when scaled before the
  // division, so divide first for those angles.
  const degrees: number =
    radians > Number.MAX_VALUE / 180
      ? (radians / Math.PI) * 180
      : (radians * 180) / Math.PI;
  const increment: IAutoMovieQuaternion =
    AutoMovieGeometryQuaternion.prepareAxisAngle(
      { x: step[0]!, y: step[1]!, z: step[2]! },
    )(degrees);
  const rotation: number[] = new Array<number>(9);
  for (let column: number = 0; column < 3; column++) {
    const value: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      increment,
      { x: frame[column]!, y: frame[3 + column]!, z: frame[6 + column]! },
    );
    rotation[column] = value.x;
    rotation[3 + column] = value.y;
    rotation[6 + column] = value.z;
  }
  return rotation;
}
