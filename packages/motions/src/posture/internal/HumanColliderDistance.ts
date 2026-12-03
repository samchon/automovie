import { AutoMovieEngineMath, AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanShapeFramingSphere } from "./prepareHumanShapeFramingSphere";
import type { IHumanColliderDistanceShapeReading } from "./IHumanColliderDistanceShapeReading";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";

export function prepareHumanColliderDistanceShape(shape: IAutoMoviePhysicalShape) {
  return {
    sphere: prepareHumanShapeFramingSphere(shape),
    distance: AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape),
  };
}

type IShape = ReturnType<typeof prepareHumanColliderDistanceShape>;

/*
 * Ordered signed-distance reduction over one actual collider placement. The
 * first strict minimum wins; conservative world spheres screen only shapes
 * unable to improve it. Each placement carries its fixed shape readers.
 */
export function prepareHumanPlacedColliderDistance<Result>(
  placements: readonly IHumanColliderPlacementPlaced<readonly IShape[]>[],
  result: (distance: number, bone: IReading["bone"]) => Result,
): (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  taper: readonly [number, number] | undefined,
  widest: number,
) => Result {
  const readings: readonly IReading[] = placements.flatMap(
    ({ bone, pose, prepared }): IReading[] =>
      prepared.map(({ sphere, distance }): IReading => ({
        bone,
        bound: sphere(pose),
        distance: distance(pose),
      })),
  );
  return (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    taper: readonly [number, number] | undefined,
    widest: number,
  ): Result => {
    let best: IReading | undefined;
    let least: number = Infinity;
    for (const reading of readings) {
      const { bound, distance }: IReading = reading;
      // A containing sphere cannot improve a distance it already lies beyond.
      if (
        best !== undefined &&
        AutoMovieEngineMath.closestPointsBetweenSegments(
          a,
          b,
          bound.centre,
          bound.centre,
        ).distance -
          bound.radius -
          widest >=
          least
      )
        continue;
      const d: number = distance(a, b, taper);
      if (best === undefined || d < least) {
        best = reading;
        least = d;
      }
    }
    if (best === undefined)
      throw new Error("A body without colliders has no distance");
    return result(least, best.bone);
  };
}

/*
 * A placed shape's bone and prepared readings.
 */
interface IReading extends IHumanColliderDistanceShapeReading {
  bone: IAutoMovieMotionHumanColliders.IPlaced["bone"];
}
