import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmPlayedWritten } from "../arm-contact-playback/prepareHumanArmPlayedWritten";
import { prepareDecodeHumanArm } from "../arm-placement/prepareDecodeHumanArm";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import type { IProblem } from "../arm-trajectory/human-arm-trajectory/IProblem";
import type { prepareHumanArmTrajectoryContext } from "../arm-trajectory/prepareHumanArmTrajectoryContext";
import { prepareHumanArmPrescribedEntry } from "../arm-trajectory/solver/prepareHumanArmPrescribedEntry";
import { readHumanArmRestInside } from "../arm-trajectory/solver/readHumanArmRestInside";
import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import type { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { prepareSupportLimbSeed } from "../locomotion/prepareSupportLimbSeed";
import { HUMAN_TRAVEL_CAR_SAMPLES } from "./HUMAN_TRAVEL_CAR_SAMPLES";

/**
 * Continue the steering grip onto a clear fixed first frame of the ride.
 *
 * The support keys locate the hand. The bowed spine determines which
 * swivels remain clear at the same wrist position and rotation.
 */
export function prepareSteeringArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  plan: IAutoMovieMotionHumanActionPlan,
  start: number,
  goal: IAutoMovieHumanLimbGoal & {
    contact: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
  },
  resolve: ReturnType<typeof prepareResolveHumanPosture>,
  bones: IHumanPoseBones,
  adjusted: boolean,
  context: ReturnType<typeof prepareHumanArmTrajectoryContext>,
): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> {
  const limb: "leftArm" | "rightArm" = `${side}Arm`;
  const hand: number = AutoMovieCoreBoneIndex[`${side}Hand`];
  const elbow: number = AutoMovieCoreBoneIndex[`${side}LowerArm`];
  const angles: ReturnType<typeof prepareHumanArmAnglesAngles> =
    prepareHumanArmAnglesAngles(side);
  const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    goal.point,
    AutoMovieCoreQuaternion.rotateVector(goal.rotation, goal.contact),
  );
  function problemAt(pose: IAutoMoviePose, time: number): IProblem {
    return {
      body,
      times: [time],
      bases: [{ pose, others: [] }],
      arms: [{ side, rest: angles(pose), sites: [{
        point, contact: goal.contact, rotation: goal.rotation,
        freedom: { type: "fixed" }, disc: 0,
      }] }],
      ratio: () => 0,
    };
  }
  function miss(pose: IAutoMoviePose, time: number): IAutoMovieMotionError | undefined {
    const wrist: IAutoMovieResolvedBone = bones(pose)[hand]!;
    const gap: number = AutoMovieCoreVector3.distance(point, AutoMovieCoreVector3.add(
      wrist.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(wrist.worldRotation, goal.contact),
    ));
    const degrees: number = AutoMovieCoreQuaternion.angle(wrist.worldRotation, goal.rotation) * 180 / Math.PI;
    if (gap <= AutoMovieCoreFilmTolerance.SITE && degrees <= AutoMovieCoreFilmTolerance.SITE_ATTITUDE)
      return undefined;
    return toHumanMotionError({
      kind: "reach",
      axis: limb,
      value: gap,
      reason: `the steering grip misses by ${(gap * 1000).toFixed(1)} mm and ${degrees.toFixed(2)} degrees`,
      fix: "place the rim within the seated arm's reach",
    }, time, point);
  }
  function checkSwing(read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionError[] {
    // Check the changed portion on the same grid used to clear the door.
    // The seat, feet and their supports use the original lower-body path.
    for (let k: number = Math.floor(start / plan.end * HUMAN_TRAVEL_CAR_SAMPLES) + 1;
      k < HUMAN_TRAVEL_CAR_SAMPLES; ++k) {
      const time: number = k / HUMAN_TRAVEL_CAR_SAMPLES * plan.end;
      const sample: ReturnType<typeof resolve> = resolve(read(time));
      if (sample.admission?.success === false) return [...sample.admission.errors];
      const frame: IProblem = problemAt(sample.pose, time);
      const error: IAutoMovieMotionError | undefined =
        miss(sample.pose, time) ?? readHumanArmRestInside(context(frame), frame);
      if (error !== undefined) return [error];
    }
    return [];
  }
  const last: IAutoMovieMotionHumanPosture = plan.posture(plan.end);
  const initial: ReturnType<typeof resolve> = resolve(last);
  const shown: IAutoMoviePose = initial.pose;
  const problem: IProblem = problemAt(shown, plan.end);
  const model: ReturnType<typeof context> = context(problem);
  const collision: IAutoMovieMotionError | undefined =
    readHumanArmRestInside(model, problem) ?? miss(shown, plan.end) ??
    (initial.admission?.success === false ? initial.admission.errors[0] : undefined);
  if (collision === undefined) {
    // The support plan has already admitted an unchanged arm on its original
    // trunk. A new swivel below changes the swing even on that same trunk.
    const errors: IAutoMovieMotionError[] = adjusted ? checkSwing(plan.posture) : [];
    return errors.length !== 0
      ? { success: false, value: null, errors }
      : { success: true, value: plan, warnings: initial.admission?.warnings };
  }
  if (start >= plan.end) return { success: false, value: null, errors: [collision] };
  // Select a clear component of the contact circle on the actual bowed trunk.
  const candidate: number[] | undefined = prepareHumanArmPrescribedEntry(model)(
    0, 0, [[model.rest[0]!]],
  );
  if (candidate === undefined) return {
    success: false, value: null,
    errors: [{ ...collision, reason: "No clear steering swivel. " + collision.reason }],
  };
  const placed: ReturnType<typeof resolve> = resolve(prepareHumanArmPlayedWritten(side)(
    last, prepareDecodeHumanArm(model.setups[0]!)(candidate), {},
  ));
  if (placed.admission?.success === false) return { ...placed.admission, value: null };
  const departed: ReturnType<typeof resolve> = resolve(plan.posture(start));
  if (departed.admission?.success === false) return { ...departed.admission, value: null };
  const seed: ReturnType<ReturnType<typeof prepareSupportLimbSeed>> =
    prepareSupportLimbSeed(body, limb)(departed.pose, placed.pose);
  if (seed === undefined) return {
    success: false, value: null,
    errors: [{ ...collision, reason: "Missing steering swivel seed. " + collision.reason }],
  };
  const length: number = plan.end - start;
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  function prepare(read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = read(t, projection, evaluation);
      if (t <= start) return posture;
      let held: IAutoMovieHumanLimbGoal | undefined =
        adjusted || t >= plan.end ? goal : posture.limbs[limb];
      // At a support key the joint angles themselves place the hand.
      if (held === undefined) {
        const key: IAutoMovieResolvedBones = bones(resolve(posture).pose);
        held = {
          point: key[hand]!.worldPosition,
          rotation: key[hand]!.worldRotation,
          bend: key[elbow]!.worldPosition,
          planted: true,
        };
      }
      return {
        ...posture,
        limbs: {
          ...posture.limbs,
          [limb]: { ...held, seed: seed!(share(Math.min(1, (t - start) / length))) },
        },
      };
    };
  }
  const posture: IAutoMovieMotionHumanActionPlan.Read = prepare(plan.posture);
  const replay: ReturnType<typeof resolve> = resolve(posture(plan.end));
  if (replay.admission?.success === false) return { ...replay.admission, value: null };
  const final: IProblem = problemAt(replay.pose, plan.end);
  const remaining: IAutoMovieMotionError | undefined =
    readHumanArmRestInside(context(final), final) ?? miss(replay.pose, plan.end);
  if (remaining !== undefined) return { success: false, value: null, errors: [remaining] };
  const errors: IAutoMovieMotionError[] = checkSwing(posture);
  if (errors.length !== 0) return { success: false, value: null, errors };
  return {
    success: true,
    warnings: [
      ...(departed.admission?.warnings ?? []),
      ...(placed.admission?.warnings ?? []),
      ...(replay.admission?.warnings ?? []),
    ],
    value: {
      ...plan,
      posture,
      preparePosture: (channels) => {
        const read: IAutoMovieMotionHumanActionPlan.Read =
          plan.preparePosture?.(channels) ?? plan.posture;
        return channels.includes(limb) ? prepare(read) : read;
      },
    },
  };
}
