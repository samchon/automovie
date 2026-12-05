import type { IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "@automovie/engine";

/**
 * How far a reached hand rotation tips what an asked upright rotation holds:
 * the angle the reached rotation's error from the asked one turns the world's
 * up through.
 * Parameter asked: The asked world hand rotation; absent when the goal asks none.
 * Parameter reached: The reached world hand rotation.
 * Returns: Degrees; infinite when either is absent.
 */
export function readHandoverUprightAngle(
  asked: IAutoMovieQuaternion | undefined,
  reached: IAutoMovieQuaternion | undefined,
): number {
  if (asked === undefined || reached === undefined) return Infinity;
  const off: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.normalize(reached),
    AutoMovieEngineQuaternion.inverse(
      AutoMovieEngineQuaternion.normalize(asked),
    ),
  );
  return (
    (Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          AutoMovieEngineQuaternion.rotateVector(off, { x: 0, y: 1, z: 0 }).y,
        ),
      ),
    ) *
      180) /
    Math.PI
  );
}
