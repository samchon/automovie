import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The turn that leans a vessel's axis from the world's up toward a region by
 * `lean` degrees: about the level line across the region's level normal, so
 * the vessel's top tips toward the body the region lies on.
 * Parameter normal: The region's outward normal, world.
 * Returns: The reader of the turn, world, from the lean, degrees; none when the
 * lean is 0 or the normal has no level part.
 */
export function prepareHumanTouchUprightTip(
  normal: IAutoMovieVector3,
): (lean: number) => IAutoMovieQuaternion {
  const level: number = Math.hypot(normal.x, normal.z);
  if (level <= 1e-6)
    return (): IAutoMovieQuaternion => AutoMovieEngineQuaternion.identity();
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(
      { x: normal.x / level, y: 0, z: normal.z / level },
      { x: 0, y: 1, z: 0 },
    ),
  );
  const turn: (lean: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  return (lean: number): IAutoMovieQuaternion =>
    lean === 0 ? AutoMovieEngineQuaternion.identity() : turn(lean);
}
