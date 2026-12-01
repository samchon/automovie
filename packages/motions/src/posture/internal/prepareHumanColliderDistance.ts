import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieMotionHumanColliders, IAutoMovieVector3 } from "@automovie/interface";
import { humanShapeFramingSphere } from "./humanShapeFramingSphere";
import { HumanColliderDistance } from "./HumanColliderDistance";
import type { IHumanColliderDistanceShapeReading } from "./IHumanColliderDistanceShapeReading";

/*
 * Prepare world bounds and shape readers for an unchanged set of posed
 * colliders. Each segment uses the same ordered minimum rule and tests only
 * the exact shapes whose bounds could improve the current best distance.
 */
export function prepareHumanColliderDistance(
  placements: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  taper?: readonly [number, number],
) => IAutoMovieMotionHumanColliders.IDistance {
  const prepared: IHumanColliderDistanceShapeReading[] = [];
  for (const { pose, shapes } of placements)
    for (const shape of shapes)
      prepared.push({
        bound: humanShapeFramingSphere(pose, shape),
        distance: AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(pose, shape),
      });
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
}
