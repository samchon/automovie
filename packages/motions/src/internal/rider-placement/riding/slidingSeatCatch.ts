import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { FORWARD } from "../../reference-frames/FORWARD";
import { UP } from "../../reference-frames/UP";
import { prepareRoot } from "../../seated-placement/seated/prepareRoot";
import { band } from "../../vehicle-transfers/sit-place/band";
import { prepareHipJoints } from "../equestrian/prepareHipJoints";
import { hipFlexion } from "../mount-transfers/hipFlexion";
import { hipRange } from "../mount-transfers/hipRange";
import { SLIDING_SEAT_LAYBACK } from "./SLIDING_SEAT_LAYBACK";
import { preparePlaceRideFeetAcquire } from "./preparePlaceRideFeetAcquire";

/**
 * Choose the rearmost supported bearing that still reaches both plates at
 * full extension. Keep the same station through the entire slide.
 * The closest approach to both plates sets the required hip flexion.
 * Roll the pelvis back by the excess, keeping the trunk upright, and
 * keep that bearing as the seat moves away from the stretchers.
 */
export function slidingSeatCatch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
  support: IAutoMovieMotionHumanPropReader,
  riding: IAutoMovieMotionHumanPosture,
  bearing: IAutoMovieVector3,
): { shift: IAutoMovieVector3; tilt: number } | undefined {
  const { seat, feet, placeFeet } = context.params;
  if (seat === undefined || feet === undefined || !placeFeet) return undefined;
  const state: Readonly<Record<string, number>> = support.state?.(context.offset) ??
    {};
  const front: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
    support.prop.point?.(seat)?.(context.offset, state);
  if (front?.rotation === undefined) return undefined;
  const forward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    front.rotation,
    FORWARD,
  );
  const surface = support.prop.affordances?.find((site) => site.id === seat);
  const rail = support.prop.affordances?.find(
    (site) => site.id === surface?.rides,
  );
  const travel: number = rail?.travel ?? 0;
  const extension: number = rail === undefined ? 0 : (state[rail.id] ?? 0);
  const finish = AutoMovieCoreVector3.addScaled(
    front.point,
    forward,
    extension - travel,
  );
  const catchPoint = AutoMovieCoreVector3.addScaled(finish, forward, travel);
  const root = prepareRoot(context.body);
  const joints = prepareHipJoints(context.body);
  const limit = { ...riding, pitch: riding.pitch - SLIDING_SEAT_LAYBACK };
  const turn = humanPostureHeading(limit);
  const level = humanPostureHeading(riding);
  const hips = joints(root(finish, limit), turn, riding.joints.hips);
  const ankles: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
  let setback: number = (surface?.depth ?? 0) / 2;
  for (const side of ["left", "right"] as const) {
    const id: string | undefined = feet[side];
    const goal: IAutoMovieHumanLimbGoal | undefined = riding.limbs[`${side}Leg`];
    if (id === undefined || goal === undefined) continue;
    const plate: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
      support.prop.point?.(id)?.(context.offset, state);
    if (plate?.rotation === undefined) continue;
    const acquire = preparePlaceRideFeetAcquire({
      contact: prepareHumanFootOffset(context.body, side, "ball")(),
    });
    const ankle = acquire(
      goal,
      plate,
      turn,
      AutoMovieCoreQuaternion.inverse(turn),
      1,
    );
    ankles[side] =
      acquire(goal, plate, level, AutoMovieCoreQuaternion.inverse(level), 1).point;
    // The rail intersects the leg sphere at b +/- sqrt(r^2 - perpendicular^2).
    // An unreachable plate is still judged by the displayed foot admission.
    const delta = AutoMovieCoreVector3.subtract(hips[side], ankle.point);
    const radius: number = band(context.body, side)[1];
    const b: number = AutoMovieCoreVector3.dot(delta, forward);
    const square: number = b * b + radius * radius -
      AutoMovieCoreVector3.dot(delta, delta);
    setback =
      Math.min(setback, Math.max(0, b + Math.sqrt(Math.max(0, square))));
  }
  const near = AutoMovieCoreVector3.addScaled(catchPoint, forward, -setback);
  const nearest = joints(root(near, riding), level, riding.joints.hips);
  let tilt: number = 0;
  for (const side of ["left", "right"] as const) {
    const ankle = ankles[side];
    if (ankle === undefined) continue;
    const flexion: number = hipFlexion(
      context.body,
      nearest[side],
      ankle,
      AutoMovieCoreVector3.add(ankle, UP),
      riding.yaw,
      riding.pitch,
    );
    tilt = Math.max(tilt, flexion - hipRange(context.body, side));
  }
  const chosen = AutoMovieCoreVector3.addScaled(front.point, forward, -setback);
  return { shift: AutoMovieCoreVector3.subtract(chosen, bearing), tilt };
}
