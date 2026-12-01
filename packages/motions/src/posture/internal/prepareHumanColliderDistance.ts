import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieMotionHumanColliders, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanShapeFramingSphere } from "./humanShapeFramingSphere";
import { HumanColliderDistance } from "./HumanColliderDistance";
import type { IHumanColliderDistanceShapeReading } from "./IHumanColliderDistanceShapeReading";

/*
 * Prepare the shapes of a set of colliders, then the world bounds and shape
 * readers of one placement of them, in the same order. Each segment uses the
 * same ordered minimum rule and tests only the exact shapes whose bounds could
 * improve the current best distance.
 */
export function prepareHumanColliderDistance(
  segments: readonly Pick<
    IAutoMovieMotionHumanColliders.IPlaced,
    "shapes"
  >[],
): (
  placements: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) => (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  taper?: readonly [number, number],
) => IAutoMovieMotionHumanColliders.IDistance {
  const shaped = segments.map(({ shapes }) =>
    shapes.map((shape) => ({
      shape,
      sphere: prepareHumanShapeFramingSphere(shape),
    })),
  );
  return (placements: readonly IAutoMovieMotionHumanColliders.IPlaced[]) => {
    const prepared: IHumanColliderDistanceShapeReading[] = placements.flatMap(
      ({ pose }, s): IHumanColliderDistanceShapeReading[] =>
        shaped[s]!.map(
          ({ shape, sphere }): IHumanColliderDistanceShapeReading => ({
            bound: sphere(pose),
            distance: AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(pose, shape),
          }),
        ),
    );
    return (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      taper?: readonly [number, number],
    ): IAutoMovieMotionHumanColliders.IDistance =>
      HumanColliderDistance(
        placements,
        a,
        b,
        taper,
        taper === undefined ? 0 : Math.max(taper[0], taper[1]),
        prepared,
      );
  };
}
