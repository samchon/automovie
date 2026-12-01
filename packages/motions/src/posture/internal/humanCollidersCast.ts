import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieVector3, IAutoMovieMotionHumanColliders } from "@automovie/interface";
import { humanCollidersReading } from "./HumanColliders";

/*
 * The first point of a posed body's colliders along a ray, by sphere tracing:
 * the signed distance at a point is how far the ray may advance without
 * passing a surface. The engine's shared ray traces those steps and reads the
 * distance gradient at a hit. A ray that starts inside the body hits at its
 * start. A hand surface laid on the trunk takes its place and facing from
 * this, on the colliders themselves.
 * Parameter body: The body.
 * Parameter bones: The posed bones to test, world frame; a segment whose bone is
 * absent is not tested.
 * Parameter from: The ray's start, world metres.
 * Parameter direction: Where it runs; any non-zero vector.
 * Parameter reach: How far it runs, metres.
 * Returns: The hit, or `undefined` when the ray misses within its reach or
 * exhausts the trace step budget.
 * When no tested segment has a shape.
 */
export function humanCollidersCast(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  reach: number,
): IAutoMovieMotionHumanColliders.IHit | undefined {
  return humanCollidersReading(body, bones).cast(from, direction, reach);
}
