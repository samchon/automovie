import { AutoMovieEnginePhysics, AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieMotionHumanColliders, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanShapeFramingSphere } from "./humanShapeFramingSphere";
import type { IHumanColliderDistanceShapeReading } from "./IHumanColliderDistanceShapeReading";


/*
 * Ordered signed-distance reduction over one actual collider placement. The
 * first strict minimum wins; conservative world spheres screen only shapes
 * unable to improve it. Fixed geometry can be supplied by the preparation.
 */
export function prepareHumanPlacedColliderDistance(
  placements: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  prepared?: readonly IHumanColliderDistanceShapeReading[],
): (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  taper: readonly [number, number] | undefined,
  widest: number,
) => IAutoMovieMotionHumanColliders.IDistance {
  const readings: readonly IReading[] = placements
    .flatMap(({ bone, pose, shapes }: IAutoMovieMotionHumanColliders.IPlaced) =>
      shapes.map((shape) => ({ bone, pose, shape })),
    )
    .map(
      ({ bone, pose, shape }, i: number): IReading => ({
        bone,
        bound:
          prepared?.[i]?.bound ?? prepareHumanShapeFramingSphere(shape)(pose),
        distance:
          prepared?.[i]?.distance ??
          AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
            pose,
            shape,
          ),
      }),
    );
  return (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    taper: readonly [number, number] | undefined,
    widest: number,
  ): IAutoMovieMotionHumanColliders.IDistance => {
    let best: IAutoMovieMotionHumanColliders.IDistance | undefined;
    for (const { bone, bound, distance } of readings) {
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
          best.distance
      )
        continue;
      const d: number = distance(a, b, taper);
      if (best === undefined || d < best.distance) best = { distance: d, bone };
    }
    if (best === undefined)
      throw new Error("A body without colliders has no distance");
    return best;
  };
}

/*
 * A placed shape's bone and prepared readings.
 */
interface IReading extends IHumanColliderDistanceShapeReading {
  bone: IAutoMovieMotionHumanColliders.IPlaced["bone"];
}
