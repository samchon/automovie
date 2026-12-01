import {
  AutoMovieEnginePhysicalShapeRay,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanColliders, IAutoMoviePhysicalShapeNearest, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import { HumanColliderDistance } from "./HumanColliderDistance";
import { HumanColliderPlacement } from "./HumanColliderPlacement";
import { prepareHumanColliderDistance } from "./HumanColliderDistance";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { lowestHumanColliders } from "./HumanColliderPlacement";

/*
 * A posed body's colliders as signed distances: how far a point, or a segment
 * (a capsule weapon's axis), lies outside the body's profile shapes (negative
 * inside), and on which segment.
 *
 * Each profile segment's shapes are placed by its bone: the segment's neutral
 * frame is its rest frame, and the canonical rig rests unrotated, so a
 * segment's posed frame is the bone's world transform applied to the segment's
 * neutral offset from the bone's rest joint. Every shape distance is the
 * engine's single owner, `physicalShapeSegmentDistance`, and the body's
 * distance is the least over its shapes, the distance to their union. A shape
 * whose bounding sphere already lies farther than the least distance found is
 * passed over without the exact query, which cannot change the least, so the
 * searches that call this in loops pay for the near shapes only.
 */
export namespace HumanColliders {
  /*
   * Where a segment comes nearest a posed body: the signed distance and the
   * bone of `distanceToSegment`, with the point of that bone's colliders
   * nearest the segment and their outward normal there, read by the engine's
   * one proximity owner (`physicalShapeNearest`). A flight's contact reads
   * where it struck and which way the surface faced.
   * Parameter body: The body.
   * Parameter bones: Its posed bones, world frame.
   * Parameter a: One end, world metres.
   * Parameter b: The other end, world metres.
   * Returns: The distance, the bone, the surface point and its outward normal.
   * When the reduction remains positive Infinity, including an
   * empty observed profile.
   */
  export function nearest(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): IAutoMovieMotionHumanColliders.INearestResult {
    const placements: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      HumanColliderPlacement(body, bones);
    const found: IAutoMovieMotionHumanColliders.IDistance =
      HumanColliderDistance(placements, a, b, undefined, 0);
    let best: IAutoMoviePhysicalShapeNearest.IResult | undefined;
    for (const { bone, pose, shapes } of placements) {
      if (bone !== found.bone) continue;
      for (const shape of shapes) {
        const near: IAutoMoviePhysicalShapeNearest.IResult =
          AutoMovieEnginePhysics.physicalShapeNearest(pose, shape, a, b);
        if (best === undefined || near.distance < best.distance) best = near;
      }
    }
    return {
      distance: found.distance,
      bone: found.bone,
      point: best!.point,
      normal: best!.normal,
    };
  }

  /*
   * The signed distance from a point to a posed body.
   * Parameter body: The body.
   * Parameter bones: Its posed bones, world frame.
   * Parameter point: The point, world metres.
   * Returns: The distance to the nearest collider and its bone.
   * When the reduction remains positive Infinity, including an
   * empty observed profile.
   */
  export function distance(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanColliders.IDistance {
    return distanceToSegment(body, bones, point, point);
  }

  /*
   * The signed distance from a segment to a posed body: the least over the
   * segment's points of their signed distance to the body's colliders. A
   * zero-length segment is a point. Given a taper, the segment is widened by a
   * radius running linearly from its end at `a` to its end at `b` (a tapered
   * capsule weapon), and the distance is less that radius at each point.
   * Parameter body: The body.
   * Parameter bones: Its posed bones, world frame.
   * Parameter a: One end, world metres.
   * Parameter b: The other end, world metres.
   * Parameter taper: The radii at `a` and at `b`, metres; absent for the bare
   * segment.
   * Returns: The distance to the nearest collider and its bone.
   * When the reduction remains positive Infinity, including an
   * empty observed profile.
   */
  export function distanceToSegment(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    taper?: readonly [number, number],
  ): IAutoMovieMotionHumanColliders.IDistance {
    const widest: number =
      taper === undefined ? 0 : Math.max(taper[0], taper[1]);
    return HumanColliderDistance(HumanColliderPlacement(body, bones), a, b, taper, widest);
  }

  /*
   * Query varying world segments and rays against one unchanged posed body
   * during a synchronous contact operation. Release the reader with that
   * operation; changed bones/profile geometry require a new reading.
   */
  export function reading(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): IReadingResult {
    const segment: IReadingResult["segment"] = prepareHumanColliderDistance(
      HumanColliderPlacement(body, bones),
    );
    return {
      segment,
      cast: (
        from: IAutoMovieVector3,
        direction: IAutoMovieVector3,
        reach: number,
      ): IAutoMovieMotionHumanColliders.IHit | undefined => {
        const hit = AutoMovieEnginePhysicalShapeRay.cast(
          (
            point: IAutoMovieVector3,
          ): IAutoMovieMotionHumanColliders.IDistance => segment(point, point),
          from,
          direction,
          reach,
        );
        return hit === undefined
          ? undefined
          : { point: hit.point, normal: hit.normal, bone: hit.sample.bone };
      },
    };
  }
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
  export function cast(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    reach: number,
  ): IAutoMovieMotionHumanColliders.IHit | undefined {
    return reading(body, bones).cast(from, direction, reach);
  }

  /*
   * The lowest world height any of a posed body's colliders reaches, metres:
   * the least over the placed shapes of their exact world axis bounds
   * (`physicalShapeBounds`). This is what a body lying or falling rests on, and
   * it is synchronous, unlike the engine's physics geometry, which needs the
   * physics runtime initialised.
   * Parameter body: The body.
   * Parameter bones: Its posed bones, world frame.
   * Returns: The least world Y of every collider, metres.
   * When the reduction remains positive Infinity, including an
   * empty observed profile.
   */
  export function lowest(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): number {
    const low: number = lowestHumanColliders(body, bones);
    if (low === Infinity)
      throw new Error("A body without colliders has no lowest point");
    return low;
  }

  /*
   * Existing posed-segment type, owned by HumanColliderPlacement.
   */
  export interface IPlaced extends IHumanColliderPlacementPlaced {}
}

/*
 * The record of `IReadingResult`'s site.
 */
type IReadingResult = {
  segment: (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    taper?: readonly [number, number],
  ) => IAutoMovieMotionHumanColliders.IDistance;
  cast: (
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    reach: number,
  ) => IAutoMovieMotionHumanColliders.IHit | undefined;
};
