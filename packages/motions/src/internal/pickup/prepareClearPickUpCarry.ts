import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../body-kinematics/readHumanBone";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { UP } from "../reference-frames/UP";
import { prepareHumanFrameLimbPlace } from "../reference-frames/prepareHumanFrameLimbPlace";
import type { preparePickUpLoad } from "./preparePickUpLoad";

/**
 * Place the upright load outside the obstructing limb's support plane.
 * The ordinary carry clears a standing forearm against the trunk. A bent
 * leg can still block the hand or its load. Use the actual stance and the
 * same elbow flexion, increasing shoulder abduction only. The plane seeds
 * a new fit. Only clearance on the fitted transport can admit it.
 */
export function prepareClearPickUpCarry(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  side: AutoMovieHumanSide,
  site: IAutoMovieRigidTransform,
  carry: IAutoMovieRigidTransform,
  wrist: IAutoMovieVector3,
  obstacle: AutoMovieHumanoidBone,
  bones: IAutoMovieResolvedBones,
  load: NonNullable<ReturnType<typeof preparePickUpLoad>>,
): IAutoMovieVector3 | undefined {
  const { body, entry } = context;
  const outward = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.prepareAxisAngle(UP)(entry.posture.yaw),
    { x: side === "left" ? 1 : -1, y: 0, z: 0 },
  );
  const inward = AutoMovieCoreVector3.scale(outward, -1);
  const project = (point: IAutoMovieVector3): number => AutoMovieCoreVector3.dot(
    point,
    outward,
  );
  const place = prepareHumanColliderPlacementPlace(
    body.colliders.segments.filter(({ bone }) => bone === obstacle),
  );
  let plane: number = -Infinity;
  for (const { pose, shapes } of place(bones))
    for (const shape of shapes)
      plane =
        Math.max(plane, project(AutoMovieCorePhysics.preparePhysicalShapeSupport(shape)(pose, outward)));
  // During a turn about the vertical, the wrist sweeps a horizontal
  // circle. Reserve its radius and the width of the arm at the joint.
  const radius: number = Math.hypot(
    wrist.x - site.position.x,
    wrist.z - site.position.z,
  );
  let depth: number = radius + Math.max(body.measure.handBreadth / 2, body.measure.forearmRadius) +
    AutoMovieCoreFilmTolerance.SELF;
  for (const shape of load.shapes) {
    const support = AutoMovieCorePhysics.preparePhysicalShapeSupport(shape)(
      load.frame,
      inward,
    );
    depth =
      Math.max(depth, project(site.position) - project(support) + AutoMovieCoreFilmTolerance.RIGID);
  }
  const limit: number = plane + depth;
  if (project(carry.position) >= limit) return undefined;
  const upper = side === "left" ? "leftUpperArm" : "rightUpperArm";
  const range = AutoMovieCoreKinematics.getConstraint(
    upper,
    readHumanBone(body, upper)?.constraint ?? null,
  )?.abduction;
  if (range === undefined || range === null) return undefined;
  const point = (angle: number): IAutoMovieVector3 =>
    prepareHumanFrameLimbPlace(context, "carry", side, "arm", angle)(
      entry.posture,
    ).position;
  const clearance = (angle: number): number => project(point(angle)) - limit;
  const low: number = Math.max(0, range.min);
  const high: number = Math.min(90, range.max);
  if (high <= low) return undefined;
  const far: number = clearance(high);
  if (far < 0) return undefined;
  const near: number = clearance(low);
  const angle: number = near >= 0 ? low : AutoMovieCoreMath.bracketedCrossing({
    f: clearance, low, high, known: { low: near, high: far },
    past: (gap: number): boolean => gap >= 0,
    tolerance: AutoMovieCoreRomTolerance,
  }).high;
  return AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(carry.rotation),
    AutoMovieCoreVector3.subtract(point(angle), carry.position),
  );
}
