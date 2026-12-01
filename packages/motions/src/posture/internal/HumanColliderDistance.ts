import { AutoMovieEnginePhysics, AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieMotionHumanColliders, IAutoMovieVector3 } from "@automovie/interface";
import { humanShapeFramingSphere } from "./humanShapeFramingSphere";
import type { IHumanColliderDistanceShapeReading } from "./IHumanColliderDistanceShapeReading";
import type { IHumanColliderDistanceWorldBall } from "./IHumanColliderDistanceWorldBall";

/*
 * Ordered signed-distance reduction over one actual collider placement. The
 * first strict minimum wins; conservative world spheres screen only shapes
 * unable to improve it. Fixed geometry can be supplied by the preparation.
 */
export function HumanColliderDistance(
  placements: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  taper: readonly [number, number] | undefined,
  widest: number,
  prepared?: readonly IHumanColliderDistanceShapeReading[],
): IAutoMovieMotionHumanColliders.IDistance {
  let best: IAutoMovieMotionHumanColliders.IDistance | undefined;
  let cursor: number = 0;
  for (const { bone, pose, shapes } of placements)
    for (const shape of shapes) {
      const reading: IHumanColliderDistanceShapeReading | undefined = prepared?.[cursor++];

      // A containing sphere cannot improve a distance it already lies beyond.
      if (best !== undefined) {
        const ball: IHumanColliderDistanceWorldBall =
          reading?.bound ?? humanShapeFramingSphere(pose, shape);
        if (
          AutoMovieEngineMath.closestPointsBetweenSegments(a, b, ball.centre, ball.centre)
            .distance -
            ball.radius -
            widest >=
          best.distance
        )
          continue;
      }
      const d: number =
        reading === undefined
          ? AutoMovieEnginePhysics.physicalShapeSegmentDistance(pose, shape, a, b, taper)
          : reading.distance(a, b, taper);
      if (best === undefined || d < best.distance) best = { distance: d, bone };
    }
  if (best === undefined)
    throw new Error("A body without colliders has no distance");
  return best;
}
