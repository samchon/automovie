import {
  AutoMovieCoreHumanoidSurfaceRays,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_MOUNT_RIDER_CENTRE } from "../mount-transfers/HUMAN_MOUNT_RIDER_CENTRE";

/**
 * How deep a hand's palm skin lies below its palm socket at the station a
 * holding hand closes on: `HumanMountRider.CENTRE` hand lengths along the
 * fingers from the palm socket, measured along the palm's normal to the body's
 * own skin. A ride's round articulated handle is held at this depth
 * (`HumanRideHands`).
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter surfaces: The body's surface rays at rest, built once by the caller.
 * Parameter bar: A centred capsule crossing the palm, if identified.
 * Parameter cross: Signed crossing angle in degrees from the transverse grip.
 * Returns: The depth, metres.
 */
export function measureRidePalmDepth(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surfaces: AutoMovieCoreHumanoidSurfaceRays.ITools,
  bar?: IAutoMoviePhysicalShapeCapsule,
  cross: number = 0,
): number {
  const palm: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"];
  const bone: IAutoMovieResolvedBone = surfaces.at(palm.bone);
  const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    bone.worldRotation,
    palm.normal,
  );
  const fingers: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    bone.worldRotation,
    palm.forward!,
  );
  const station: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    bone.worldPosition,
    AutoMovieCoreVector3.scale(
      fingers,
      HUMAN_MOUNT_RIDER_CENTRE * body.measure.hand,
    ),
  );
  const skin: IAutoMovieVector3 = surfaces.exit(palm.bone, station, normal);
  let depth: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(skin, station),
    normal,
  );
  if (bar === undefined) return depth;
  // The centre ray can miss a deeper ridge along the width of the hand.
  // The entire rounded bar must clear every palm solid. For each overlapping
  // convex solid, its supporting plane brackets the exit along the normal.
  const hand = body.profile.segments.find(
    (segment) => segment.bone === palm.bone,
  );
  if (hand === undefined) return depth;
  const frame: IAutoMovieRigidTransform = {
    position: bone.worldPosition,
    rotation: bone.worldRotation,
  };
  const transverse = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.cross(normal, fingers),
  );
  const offset: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    cross === 0
      ? transverse
      : AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.prepareAxisAngle(normal)(cross),
          transverse,
        ),
    bar.halfLength,
  );
  const radii: readonly [number, number] = [bar.radius, bar.radius];
  for (const shape of hand.shapes) {
    const distance: AutoMovieCorePhysics.SegmentDistance =
      AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape)(frame);
    const gap = (d: number): number => {
      const centre = AutoMovieCoreVector3.addScaled(
        station,
        normal,
        d + radii[0],
      );
      return distance(
        AutoMovieCoreVector3.subtract(centre, offset),
        AutoMovieCoreVector3.add(centre, offset),
        radii,
      );
    };
    const low: number = gap(depth);
    if (low >= 0) continue;
    const support = AutoMovieCorePhysics.preparePhysicalShapeSupport(shape)(
      frame,
      normal,
    );
    const high: number = AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.subtract(support, station),
      normal,
    );
    if (high <= depth) continue;
    const above: number = gap(high);
    depth = above <= 0 ? high : AutoMovieCoreMath.bracketedCrossing({
      f: gap,
      past: (value: number): boolean => value >= 0,
      known: { low, high: above },
      low: depth,
      high,
      tolerance: Number.EPSILON * Math.max(1, high),
    }).high;
  }
  return depth;
}
