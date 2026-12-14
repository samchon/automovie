import { AutoMovieCoreBoneIndex, AutoMovieCoreMotionSampling } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import type { IProblem } from "../arm-trajectory/human-arm-trajectory/IProblem";
import { prepareHumanArmTrajectoryContext } from "../arm-trajectory/prepareHumanArmTrajectoryContext";
import { readHumanArmRestInside } from "../arm-trajectory/solver/readHumanArmRestInside";
import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import type { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareSupportLimbSeed } from "../locomotion/prepareSupportLimbSeed";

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
  resolve: ReturnType<typeof prepareResolveHumanPosture>,
  bones: IHumanPoseBones,
): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> {
  const limb: "leftArm" | "rightArm" = `${side}Arm`;
  const hand: number = AutoMovieCoreBoneIndex[`${side}Hand`];
  const elbow: number = AutoMovieCoreBoneIndex[`${side}LowerArm`];
  const angles: ReturnType<typeof prepareHumanArmAnglesAngles> =
    prepareHumanArmAnglesAngles(side);
  const context: ReturnType<typeof prepareHumanArmTrajectoryContext> =
    prepareHumanArmTrajectoryContext(body, [side]);
  function inside(pose: IAutoMoviePose): IAutoMovieMotionError | undefined {
    const problem: IProblem = {
      body,
      times: [plan.end],
      bases: [{ pose, others: [] }],
      arms: [{ side, rest: angles(pose), sites: [undefined] }],
      ratio: () => 0,
    };
    return readHumanArmRestInside(context(problem), problem);
  }
  const last: IAutoMovieMotionHumanPosture = plan.posture(plan.end);
  const shown: IAutoMoviePose = resolve(last).pose;
  const collision: IAutoMovieMotionError | undefined = inside(shown);
  if (collision === undefined) return { success: true, value: plan };
  if (start >= plan.end) return { success: false, value: null, errors: [collision] };
  const wrist: IAutoMovieResolvedBone = bones(shown)[hand]!;
  const goal: IAutoMovieHumanLimbGoal = {
    point: wrist.worldPosition,
    rotation: wrist.worldRotation,
    bend: AutoMovieMotionHumanBend.prepareHang(
      body,
      side,
      (body.measure.upperArmRadius + body.measure.forearmRadius) / body.measure.upperArm,
    )(last),
    reach: "exact",
    planted: true,
  };
  const placed: ReturnType<typeof resolve> = resolve({
    ...last,
    limbs: { ...last.limbs, [limb]: goal },
  });
  if (placed.admission?.success === false) return { ...placed.admission, value: null };
  const seed: ReturnType<ReturnType<typeof prepareSupportLimbSeed>> =
    prepareSupportLimbSeed(body, limb)(resolve(plan.posture(start)).pose, placed.pose);
  if (seed === undefined) return { success: false, value: null, errors: [collision] };
  const length: number = plan.end - start;
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  function prepare(read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = read(t, projection, evaluation);
      if (t <= start) return posture;
      let held: IAutoMovieHumanLimbGoal | undefined =
        t >= plan.end ? goal : posture.limbs[limb];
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
  const remaining: IAutoMovieMotionError | undefined = inside(resolve(posture(plan.end)).pose);
  if (remaining !== undefined) return { success: false, value: null, errors: [remaining] };
  return {
    success: true,
    warnings: placed.admission?.warnings,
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
