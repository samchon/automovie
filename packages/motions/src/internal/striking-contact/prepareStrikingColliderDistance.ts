import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieMotionHumanStrikingContact, IAutoMovieVector3 } from "@automovie/interface";

/** Measure clearance from a point to the prepared collider. */
export function prepareStrikingColliderDistance(
  shape: IAutoMovieMotionHumanStrikingContact.ICollider,
): (p: IAutoMovieVector3) => number {
  const nearest: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest
  > = AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape.shape);
  return (p: IAutoMovieVector3): number => nearest(shape.pose, p, p).distance;
}
