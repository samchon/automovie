import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLowerHumanPosture } from "../body-kinematics/prepareLowerHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareRested as seatedHandsPrepareRested } from "../body-kinematics/seated-hands/prepareRested";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { preparePickUpPostureShoulder } from "../prop-handling/preparePickUpPostureShoulder";
import { ZERO_TUPLE as ZERO } from "../reference-frames/ZERO_TUPLE";
import { prepareRoot as seatedPrepareRoot } from "../seated-placement/seated/prepareRoot";
import { prepareSocket as seatedPrepareSocket } from "../seated-placement/seated/prepareSocket";
import { prepareHumanTrunkPoseIncline } from "../trunk-pose/prepareHumanTrunkPoseIncline";
import type { IStance as IPickUpPostureStance } from "./pick-up-posture/IStance";
import { SEATED_LEAN as PICK_UP_POSTURE_SEATED_LEAN } from "./pick-up-posture/SEATED_LEAN";
import { SEATED_REACH as PICK_UP_POSTURE_SEATED_REACH } from "./pick-up-posture/SEATED_REACH";

/**
 * A seated body leaned forward until the arm reaches a grip: the trunk inclines
 * about the seat, the pelvis and the spine sharing the lean
 * (`humanTrunkPoseIncline`), the seat socket kept on the seat and the feet where
 * they rest, as a seated person reaches past the arm by leaning
 * (`SEATED_LEAN`), up to the seated reach (`SEATED_REACH`). The least lean that
 * brings the shoulder within the reach is taken.
 * Parameter context: The action's context; its entry is seated.
 * Parameter side: The reaching arm.
 * Parameter grip: The grip point, world metres.
 * Parameter reach: How near the shoulder must come to the grip, metres; the upper
 * arm and the forearm together when absent.
 * Returns: The leaned stance.
 * When the grip lies beyond the seated reach, or no lean
 * up to `SEATED_LEAN` brings the shoulder within reach: the person stands and
 * steps closer first.
 */
export function pickUpPostureLeaned(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
  grip: IAutoMovieVector3,
  reach?: number,
): IAutoMovieResult<IPickUpPostureStance, IAutoMovieMotionError, null> {
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const base: IAutoMovieMotionHumanBase = context.entry.base;
  if (base.kind !== "seated")
    throw new Error("A seated lean of a body that is not seated");
  const limit: number =
    reach ?? context.body.measure.upperArm + context.body.measure.forearm;
  const free: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const requested: readonly AutoMovieHumanoidBone[] = [
    `${free}UpperArm`,
    `${free}LowerArm`,
    `${free}Hand`,
  ];
  // The free arm as the entry shows it, the rest it slides on from.
  const initial: IAutoMovieResolvedBones = preparePoseBones(
    context.body,
    requested,
  )(context.entry.pose);
  const wrist: IAutoMovieResolvedBone =
    initial[AutoMovieCoreBoneIndex[`${free}Hand`]]!;
  const elbow: IAutoMovieResolvedBone =
    initial[AutoMovieCoreBoneIndex[`${free}LowerArm`]]!;
  const shoulder: IAutoMovieVector3 =
    initial[AutoMovieCoreBoneIndex[`${free}UpperArm`]]!.worldPosition;
  const upperReference: readonly [number, number, number] =
    (free === "left"
      ? entry.joints.leftUpperArm
      : entry.joints.rightUpperArm) ?? ZERO;
  const lowerReference: readonly [number, number, number] =
    (free === "left"
      ? entry.joints.leftLowerArm
      : entry.joints.rightLowerArm) ?? ZERO;
  const freeShoulder: ReturnType<typeof preparePickUpPostureShoulder> =
    preparePickUpPostureShoulder(context, free);
  const sideShoulder: ReturnType<typeof preparePickUpPostureShoulder> =
    preparePickUpPostureShoulder(context, side);
  const socketOf: ReturnType<typeof seatedPrepareSocket> =
    seatedPrepareSocket(context.body);
  const rootOf: ReturnType<typeof seatedPrepareRoot> = seatedPrepareRoot(
    context.body,
  );
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const settle: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(context.body)();
  // Reach probes read only the trunk, so hand-rest goals belong to actual
  // output lowering rather than every discarded bisection trial.
  function leanBody(
    posture: IAutoMovieMotionHumanPosture,
    pitch: number,
  ): IAutoMovieMotionHumanPosture {
    if (pitch <= 0) return posture;
    const socket: IAutoMovieVector3 = socketOf(posture);
    const tilt: ILeanedLeanBodyTilt = incline(posture.joints, pitch);
    const heading: Pick<IAutoMovieMotionHumanPosture, LeanedLeanBodyHeading> = {
      yaw: posture.yaw,
      pitch: posture.pitch + tilt.pitch,
      roll: posture.roll,
    };
    return settle({
      ...posture,
      ...heading,
      root: rootOf(socket, heading),
      joints: tilt.joints,
    });
  }
  const lower: IPickUpPostureStance["lower"] = (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    const angle: number = pitch * ratio;
    if (angle <= 0) return posture;
    const leant: IAutoMovieMotionHumanPosture = leanBody(posture, angle);
    if (
      context.entry.holds[free] !== undefined ||
      base.seat?.armrests?.[free] !== undefined
    )
      return leant;

    // A free hand rests where the leaned body sets it, on the thigh or
    // the armrest, as it rested sitting; a hand that holds keeps its goal.
    // The rest is read from the leaned body's legs alone, as `seated.rested`
    // takes it: the arms' own goals would only be solved to be replaced.
    const rested: IAutoMovieMotionHumanPosture = seatedHandsPrepareRested(
      context.body,
      base.seat?.armrests,
      posture.yaw,
    )(
      {
        ...leant,
        limbs: {
          ...(leant.limbs.leftLeg === undefined
            ? {}
            : { leftLeg: leant.limbs.leftLeg }),
          ...(leant.limbs.rightLeg === undefined
            ? {}
            : { rightLeg: leant.limbs.rightLeg }),
        },
      },
      1,
    );
    // The hand slides forward on the thigh as far as the shoulder has come
    // forward, up to the knee, half a thigh ahead of the rest (provisional),
    // so the arm keeps the shape it rested in.
    const yaw: number = (posture.yaw * Math.PI) / 180;
    const ahead: IAutoMovieVector3 = {
      x: Math.sin(yaw),
      y: 0,
      z: Math.cos(yaw),
    };
    const goal: FreeGoal =
      free === "left" ? rested.limbs.leftArm : rested.limbs.rightArm;
    if (goal === undefined) return leant;
    const slide: number = Math.min(
      0.5 * context.body.measure.thigh,
      Math.max(
        0,
        AutoMovieCoreVector3.dot(
          AutoMovieCoreVector3.subtract(freeShoulder(leant), shoulder),
          ahead,
        ),
      ),
    );
    // Start and finish on the displayed entry arm. A new full thigh goal
    // at the first nonzero lean lets the swivel choose a different elbow.
    const moved: IAutoMovieHumanLimbGoal = {
      ...goal,
      point: AutoMovieCoreVector3.prepareLerp(
        wrist.worldPosition,
        AutoMovieCoreVector3.addScaled(goal.point, ahead, slide),
      )(ratio),
      rotation: AutoMovieCoreQuaternion.prepareSlerp(
        wrist.worldRotation,
        goal.rotation ?? wrist.worldRotation,
      )(ratio),
      bend: AutoMovieCoreVector3.prepareLerp(
        elbow.worldPosition,
        goal.bend,
      )(ratio),
      reference: { upper: upperReference, lower: lowerReference },
    };
    return {
      ...leant,
      limbs:
        free === "left"
          ? { ...leant.limbs, leftArm: moved }
          : { ...leant.limbs, rightArm: moved },
    };
  };
  function far(pitch: number): number {
    return AutoMovieCoreVector3.length(
      AutoMovieCoreVector3.subtract(grip, sideShoulder(leanBody(entry, pitch))),
    );
  }
  // The seated reach from the upright shoulder, ahead and aside.
  const from: IAutoMovieVector3 = sideShoulder(entry);
  const toward: number = Math.atan2(grip.x - from.x, grip.z - from.z);
  const off: number = toward - (entry.yaw * Math.PI) / 180;
  const extent: number =
    (context.body.measure.upperArm +
      context.body.measure.forearm +
      context.body.measure.hand) *
    (Math.cos(off) ** 2 * PICK_UP_POSTURE_SEATED_REACH[0] +
      Math.sin(off) ** 2 * PICK_UP_POSTURE_SEATED_REACH[1]);
  const away: number = AutoMovieCoreVector3.length(
    AutoMovieCoreVector3.subtract(grip, from),
  );
  if (away > extent)
    return refuseHumanMotion({
      kind: "reach",
      axis: "prop",
      value: away,
      feasible: { kind: "range", minimum: 0, maximum: extent, unit: "m" },
      reason: `${context.subject}: the grip lies ${away.toFixed(3)} m from the ${side} shoulder, beyond the ${extent.toFixed(3)} m a seated person reaches by leaning; stand and step closer first`,
      fix: "stand and step closer first, or bring the prop within the seated reach",
    }, context.entry.time, grip);
  // The shoulder can pass the grip. If both ends miss, locate the closest
  // approach on the forward arc (Brent 1973) before bracketing first reach.
  let pitch: number = 0;
  if (away > limit) {
    const resolution: number = 0.01;
    let high: number = PICK_UP_POSTURE_SEATED_LEAN;
    const last: number = far(high);
    if (last > limit) {
      const closest: AutoMovieCoreMath.IBracketedMinimumResult =
        AutoMovieCoreMath.bracketedMinimum(far, 0, high, resolution);
      if (closest.value > limit) {
        const distance: number = Math.min(away, last, closest.value);
        return refuseHumanMotion({
          kind: "reach",
          axis: "prop",
          value: distance,
          feasible: { kind: "range", minimum: 0, maximum: limit, unit: "m" },
          reason: `${context.subject}: the nearest seated grip lies ${distance.toFixed(3)} m from the ${side} shoulder, beyond the arm's ${limit.toFixed(3)} m`,
          fix: "stand and step closer first, or bring the prop within the seated reach",
        }, context.entry.time, grip);
      }
      high = closest.at;
    }
    pitch = AutoMovieCoreMath.bracketedBisection(
      (lean: number): boolean => far(lean) > limit,
      0,
      high,
      resolution,
    );
  }
  const at: IPickUpPostureStance["at"] = (
    ratio: number,
  ): IAutoMovieMotionHumanPosture => lower(entry, ratio);
  const value: IPickUpPostureStance = {
    posture: at(1),
    at,
    lower,
  };
  return { success: true, value };
}

/**
 * The alternatives of `LeanedLeanBodyHeading`'s site.
 */
type LeanedLeanBodyHeading = "yaw" | "pitch" | "roll";

/**
 * The record of `ILeanedLeanBodyTilt`'s site.
 */
type ILeanedLeanBodyTilt = {
  pitch: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
};

/**
 * A free arm may have no reachable thigh contact.
 */
type FreeGoal = IAutoMovieHumanLimbGoal | undefined;
