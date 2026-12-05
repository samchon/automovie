import {
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A frame at a point from its unit +Y and a unit +Z square to it.
 *
 *   +X completes a right-handed frame.
 *
 * @param position The frame's origin.
 * @param y The unit +Y.
 * @param z The unit +Z, square to `y`.
 * @returns The frame.
 */
export function frameHumanSurface(
  position: IAutoMovieVector3,
  y: IAutoMovieVector3,
  z: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.cross(y, z);
  const out: number[] = [0, 0, 0, 1];
  AutoMovieEngineSweepRotation.fromBasis(
    [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z],
    0,
    3,
    6,
    out,
    0,
  );
  return {
    position,
    rotation: { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! },
  };
}
