import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieMotionHumanColliders, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanShapeFramingSphere } from "./humanShapeFramingSphere";
import { HumanColliderDistance } from "./HumanColliderDistance";
import type { IHumanColliderDistanceShapeReading } from "./IHumanColliderDistanceShapeReading";

/*
 * Prepare the shapes of a set of colliders, then the world bounds and shape
 * readers of one placement of them, in the same order, each placement read by
 * its own shapes, so a placement may leave segments out. Each segment uses the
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
  function frame(shapes: IAutoMovieMotionHumanColliders.IPlaced["shapes"]) {
    return shapes.map((shape) => ({
      shape,
      sphere: prepareHumanShapeFramingSphere(shape),
    }));
  }
  const shaped = segments.map(({ shapes }) => ({
    shapes,
    framed: frame(shapes),
  }));
  return (placements: readonly IAutoMovieMotionHumanColliders.IPlaced[]) => {
    // Each placement is read by its own shapes: a placement keeps the
    // segments' order and may leave some out, so its segment is the next one
    // with its shapes; one that no segment gives is framed from its own.
    let k: number = 0;
    const prepared: IHumanColliderDistanceShapeReading[] = placements.flatMap(
      ({ pose, shapes }): IHumanColliderDistanceShapeReading[] => {
        while (k < shaped.length && shaped[k]!.shapes !== shapes) ++k;
        return (k < shaped.length ? shaped[k++]!.framed : frame(shapes)).map(
          ({ shape, sphere }): IHumanColliderDistanceShapeReading => ({
            bound: sphere(pose),
            distance: AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(pose, shape),
          }),
        );
      },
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
