import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The heading of a world rotation's forward (+Z) projected on the floor.
 * Parameter rotation: A world rotation.
 * Returns: Degrees about +Y.
 */
export function humanFrameHeading(rotation: IAutoMovieQuaternion): number {
  const f: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return (Math.atan2(f.x, f.z) * 180) / Math.PI;
}
