import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreMotionProfile,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type IAutoMovieCoreKernelError,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanHandFrame } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame";
import { prepareReferenceFrameAt } from "../reference-frames/prepareReferenceFrameAt";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { readHumanFrameProp } from "../reference-frames/readHumanFrameProp";
import type { HangHoldAnchor } from "./HangHoldAnchor";
import type { IBaseHangingSwingPlan } from "./IBaseHangingSwingPlan";
import { readHangHoldAnchor } from "./readHangHoldAnchor";
import { stagedHangHoldName } from "./stagedHangHoldName";

/**
 * Prepares a hanging pendulum swing once: the hinge the displayed palms define
 * on one or two stationary grips, the body's mass and moment about it, and the
 * pendulum profile that releases at the amplitude.
 *
 * @param context The action's context; its entry hangs on the grips.
 * @param props The holds and the amplitude, degrees.
 * @param end The action's end, seconds, through which the bar must rest.
 * @returns The prepared swing, or findings for the entry, amplitude and grips.
 */
export function prepareBaseHangingSwingPlan(
  context: IAutoMovieMotionHumanActionContext,
  { holds, amplitude }: IAutoMovieMotionHumanBase.IMeasureSwing,
  end: number,
): IAutoMovieResult<IBaseHangingSwingPlan, IAutoMovieMotionError, null> {
  const { body, entry } = context;
  if (entry.base.kind !== "hanging" || (context.beneath?.length ?? 0) !== 0)
    return refuseHumanMotion({
      kind: "base", axis: "base", value: entry.base.kind,
      reason: "the pendulum uses a displayed shape already hanging on stationary grips",
      fix: "enter hanging from the specified grips",
    }, context.offset, entry.posture.root);
  if (amplitude === "entered")
    return refuseHumanMotion({
      kind: "affordance", axis: "amplitude", value: amplitude,
      reason: "the pendulum service cannot infer amplitude from entry motion",
      fix: "give the swing amplitude in degrees",
    }, context.offset, entry.posture.root);
  if (amplitude === "giant")
    return refuseHumanMotion({
      kind: "affordance", axis: "amplitude", value: amplitude,
      reason: "a giant requires a full-rotation drive through the inverted balance",
      fix: "give a pendulum amplitude below 180 degrees",
    }, context.offset, entry.posture.root);
  const range: IAutoMovieResult<number, IAutoMovieMotionError, null> =
    admitHumanNumericRange("amplitude", amplitude, {
      kind: "range",
      minimum: 0,
      maximum: 180,
      unit: "deg",
      open: "both",
    });
  if (!range.success) return range;
  const warnings: IAutoMovieMotionError[] = [];
  if (
    holds.length < 1 ||
    holds.length > 2 ||
    entry.supports.length !== holds.length
  )
    return refuseHolds("one or two handholds must match the entered support count");
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(entry.pose);
  const supports: IAutoMovieMotionHumanEntryState.ISupport[] = [];
  const frames: IAutoMovieRigidTransform[] = [];
  const readers: Map<string, IAutoMovieMotionHumanPropReader> = new Map();
  for (const hold of holds) {
    const { effector, target } = hold;
    const anchor: HangHoldAnchor = readHangHoldAnchor(target);
    if (
      effector.type !== "hand" || anchor.type !== "site" ||
      anchor.entity === undefined || anchor.entity === context.subject ||
      hold.kind === "bear" || hold.step === true
    ) return refuseHolds("each hand must grip a stationary prop site");
    const entity: string = anchor.entity;
    const point: string = stagedHangHoldName(anchor.site, target);
    const part: "leftHand" | "rightHand" = `${effector.side}Hand`;
    if (
      supports.some((
      contact: IAutoMovieMotionHumanEntryState.ISupport,
    ): boolean => contact.part === part)
    )
      return refuseHolds(`the ${part} cannot occupy two positions on the hinge`);
    const support: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      entry.supports.find((
        contact: IAutoMovieMotionHumanEntryState.ISupport,
      ): boolean =>
      contact.part === part && contact.kind === "grip" &&
      contact.support.kind === "prop" && contact.support.subject === entity &&
      contact.support.point === point,
    );
    if (support === undefined)
      return refuseHolds(`the ${part} does not enter gripping ${entity}.${point}`);
    if (!readers.has(entity)) {
      const reader: IAutoMovieMotionHumanPropReader | undefined = readHumanFrameProp(
        context,
        entity,
      );
      if (reader === undefined)
        return refuseHolds(`the grip names the absent prop ${entity}`);
      const stationary: ReturnType<IBaseHangingSwingPlan["admitEnd"]> = admitReader(
        reader,
        end,
      );
      if (!stationary.success) return { ...stationary, warnings };
      readers.set(entity, reader);
    }
    const frame: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> =
      prepareReferenceFrameAt(context, { target })(0);
    warnings.push(...(frame.warnings ?? []));
    if (!frame.success) return { ...frame, warnings };
    const grip: IAutoMovieVector3 = AutoMovieMotionHumanHandFrame.prepareOf(
      body, effector.side, "grip",
    )(bones).point;
    const miss: number = AutoMovieCoreVector3.distance(
      grip,
      frame.value.position,
    );
    if (miss > AutoMovieCoreFilmTolerance.SITE)
      return refuseHolds(`the ${part} misses ${entity}.${point} by ${miss} m`, grip);
    supports.push(support);
    frames.push(frame.value);
  }
  const first: IAutoMovieRigidTransform = frames[0]!;
  const pivot: IAutoMovieVector3 = first.position;
  const line: IAutoMovieVector3 = frames.length === 1
    ? AutoMovieCoreQuaternion.rotateVector(first.rotation, {
        x: 1,
        y: 0,
        z: 0,
      })
    : AutoMovieCoreVector3.subtract(frames[1]!.position, pivot);
  const length: number = Math.hypot(line.x, line.z);
  if (length <= AutoMovieCoreFilmTolerance.REFINEMENT)
    return refuseHolds(`the horizontal span of the hinge is only ${length} m`, pivot);
  if (Math.abs(line.y) > AutoMovieCoreFilmTolerance.REFINEMENT)
    return refuseHolds(`the hinge rises by ${line.y} m across the grips`, pivot);
  const axis: IAutoMovieVector3 = {
    x: line.x / length,
    y: 0,
    z: line.z / length,
  };
  const { parts, centre } =
    AutoMovieCoreKinematics.prepareAutoMovieMassModel(body.massModel).pose(
      bones,
    );
  const radial: IAutoMovieVector3 = perpendicular(centre);
  const arm: number = AutoMovieCoreVector3.length(radial);
  if (arm <= 0)
    return refuseHolds("the centre of mass lies on the hinge", centre);
  let mass: number = 0;
  let moment: number = 0;
  for (const { centerOfMass, inertia, inertiaRotation, mass: weight } of parts) {
    mass += weight;
    const local: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(inertiaRotation),
      axis,
    );
    const offset: IAutoMovieVector3 = perpendicular(centerOfMass);
    moment += inertia.x * local.x ** 2 + inertia.y * local.y ** 2 + inertia.z * local.z ** 2 +
      weight * AutoMovieCoreVector3.dot(offset, offset);
  }
  const prepared: IAutoMovieResult<
    AutoMovieCoreMotionProfile.IPendulumPlan,
    IAutoMovieCoreKernelError<AutoMovieCoreMotionProfile.ProfileRefusal>,
    null
  > = AutoMovieCoreMotionProfile.prepare({
    type: "pendulum",
    start: 0,
    release: range.value,
    pendulum: { rest: 0, mass, moment, arm },
  });
  warnings.push(...(prepared.warnings ?? []).map(locate));
  const notices: Pick<ReturnType<typeof prepareBaseHangingSwingPlan>, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  if (!prepared.success)
    return { success: false, value: null, errors: prepared.errors.map(locate), ...notices };
  const profile: AutoMovieCoreMotionProfile.IPendulumPlan = prepared.value;
  const opening: number = Math.atan2(axis.z * radial.x - axis.x * radial.z, -radial.y) /
    AutoMovieCoreQuaternion.DEG2RAD;
  const hips: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.hips]!.worldPosition;
  const radius: number = AutoMovieCoreVector3.length(perpendicular(hips));
  const value: IBaseHangingSwingPlan = {
    measure: {
      period: profile.period,
      speed: radius * Math.abs(profile.at(profile.period / 4).rate) * AutoMovieCoreQuaternion.DEG2RAD,
    },
    profile,
    pivot,
    axis,
    opening,
    supports,
    admitEnd,
  };
  return { success: true, value, ...notices };

  function locate(
    source: IAutoMovieCoreKernelError<AutoMovieCoreMotionProfile.ProfileRefusal>,
  ): IAutoMovieMotionError {
    return toHumanMotionError(
      {
        kind: source.cause === "libration" ? "parameter" : "affordance",
        performer: context.subject,
        axis: source.cause === "libration" ? "amplitude" : "holds",
        value: source.value,
        feasible: source.feasible,
        reason: source.reason,
        fix: source.fix,
        source,
      },
      context.offset,
      pivot,
      source.severity,
    );
  }

  function admitEnd(to: number): ReturnType<IBaseHangingSwingPlan["admitEnd"]> {
    if (to !== end)
      for (const reader of readers.values()) {
        const stationary: ReturnType<IBaseHangingSwingPlan["admitEnd"]> = admitReader(
          reader,
          to,
        );
        if (!stationary.success) return stationary;
      }
    return { success: true, value: undefined };
  }

  function admitReader(
    reader: IAutoMovieMotionHumanPropReader,
    to: number,
  ): ReturnType<IBaseHangingSwingPlan["admitEnd"]> {
    const { motion, point, poseAt, mounted, worn, held } = reader.prop;
    if (!(reader.restsThrough?.(context.offset + to) ??
      (motion === undefined && point === undefined && poseAt === undefined &&
        mounted === undefined && worn === undefined && held === undefined)))
      return refuseHolds(`the grip on ${reader.prop.subject} moves before ${to} s`, entry.posture.root, false);
    return { success: true, value: undefined };
  }

  function perpendicular(point: IAutoMovieVector3): IAutoMovieVector3 {
    const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      point,
      pivot,
    );
    return AutoMovieCoreVector3.subtract(
      offset,
      AutoMovieCoreVector3.scale(axis, AutoMovieCoreVector3.dot(axis, offset)),
    );
  }
  function refuseHolds(
    reason: string,
    point: IAutoMovieVector3 = entry.posture.root,
    includeFrameWarnings: boolean = true,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    const refusal: ReturnType<typeof refuseHumanMotion> = refuseHumanMotion(
      {
        kind: "reach",
        axis: "holds",
        value: holds,
        reason,
        fix: "establish one or two grips on a stationary horizontal bar first",
      },
      context.offset,
      point,
    );
    return includeFrameWarnings && warnings.length > 0
      ? { ...refusal, warnings }
      : refusal;
  }
}
