import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionProfile,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHandFrame } from "../../authoring/AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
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
 * @returns The prepared swing.
 * @throws {AutoMovieMotionHumanRefusal} When the entry is not hanging, the
 *   amplitude reaches a giant, or the palms do not define a stationary
 *   horizontal hinge.
 */
export function prepareBaseHangingSwingPlan(
  context: IAutoMovieMotionHumanActionContext,
  { holds, amplitude }: IAutoMovieMotionHumanBase.IMeasureSwing,
  end: number,
): IBaseHangingSwingPlan {
  const { body, entry } = context;
  if (entry.base.kind !== "hanging" || (context.beneath?.length ?? 0) !== 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base", axis: "base", value: entry.base.kind,
      reason: "the pendulum uses a displayed shape already hanging on stationary grips",
      fix: "enter hanging from the specified grips",
    });
  if (amplitude === "giant")
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance", axis: "amplitude", value: amplitude,
      reason: "a giant requires a full-rotation drive through the inverted balance",
      fix: "give a pendulum amplitude below 180 degrees",
    });
  AutoMovieMotionHumanRefusal.Bound.within(
    "amplitude",
    amplitude,
    0,
    180,
    "deg",
    "both",
  );
  if (holds.length < 1 || holds.length > 2 || entry.supports.length !== holds.length)
    refuseHolds();
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(entry.pose);
  const supports: IAutoMovieMotionHumanEntryState.ISupport[] = [];
  const frames: IAutoMovieRigidTransform[] = [];
  const readers: Map<string, IAutoMovieMotionHumanPropReader> = new Map();
  for (const hold of holds) {
    const { effector, target } = hold;
    const anchor = readHangHoldAnchor(target);
    if (
      effector.type !== "hand" || anchor.type !== "site" ||
      anchor.entity === undefined || anchor.entity === context.subject ||
      hold.kind === "bear" || hold.step === true
    ) refuseHolds();
    const point: string = stagedHangHoldName(anchor.site, target);
    const part: "leftHand" | "rightHand" = `${effector.side}Hand`;
    if (supports.some((contact): boolean => contact.part === part)) refuseHolds();
    const support = entry.supports.find((contact): boolean =>
      contact.part === part && contact.kind === "grip" &&
      contact.support.kind === "prop" && contact.support.subject === anchor.entity &&
      contact.support.point === point,
    );
    if (support === undefined) refuseHolds();
    if (!readers.has(anchor.entity)) {
      const reader: IAutoMovieMotionHumanPropReader = context.prop(anchor.entity);
      admitReader(reader, end);
      readers.set(anchor.entity, reader);
    }
    const frame: IAutoMovieRigidTransform =
      AutoMovieMotionHumanFrame.prepareAt(context, { target })(0);
    const grip: IAutoMovieVector3 = AutoMovieMotionHumanHandFrame.prepareOf(
      body, effector.side, "grip",
    )(bones).point;
    if (AutoMovieEngineVector3.distance(grip, frame.position) >
      AutoMovieEngineFilmTolerance.SITE) refuseHolds();
    supports.push(support);
    frames.push(frame);
  }
  const first: IAutoMovieRigidTransform = frames[0]!;
  const pivot: IAutoMovieVector3 = first.position;
  const line: IAutoMovieVector3 = frames.length === 1
    ? AutoMovieEngineQuaternion.rotateVector(first.rotation, {
        x: 1,
        y: 0,
        z: 0,
      })
    : AutoMovieEngineVector3.subtract(frames[1]!.position, pivot);
  const length: number = Math.hypot(line.x, line.z);
  if (length <= AutoMovieEngineFilmTolerance.REFINEMENT ||
    Math.abs(line.y) > AutoMovieEngineFilmTolerance.REFINEMENT) refuseHolds();
  const axis: IAutoMovieVector3 = {
    x: line.x / length,
    y: 0,
    z: line.z / length,
  };
  const { parts, centre } =
    AutoMovieEngineKinematics.prepareAutoMovieMassModel(body.massModel).pose(
      bones,
    );
  const radial: IAutoMovieVector3 = perpendicular(centre);
  const arm: number = AutoMovieEngineVector3.length(radial);
  if (arm <= 0) refuseHolds();
  let mass: number = 0;
  let moment: number = 0;
  for (const { centerOfMass, inertia, inertiaRotation, mass: weight } of parts) {
    mass += weight;
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(inertiaRotation),
      axis,
    );
    const offset: IAutoMovieVector3 = perpendicular(centerOfMass);
    moment += inertia.x * local.x ** 2 + inertia.y * local.y ** 2 + inertia.z * local.z ** 2 +
      weight * AutoMovieEngineVector3.dot(offset, offset);
  }
  const profile: AutoMovieEngineMotionProfile.IPendulumPlan = AutoMovieEngineMotionProfile.prepare(
    {
      type: "pendulum",
      start: 0,
      release: amplitude,
      pendulum: { rest: 0, mass, moment, arm },
    },
  );
  const opening: number = Math.atan2(axis.z * radial.x - axis.x * radial.z, -radial.y) /
    AutoMovieEngineQuaternion.DEG2RAD;
  const hips: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const radius: number = AutoMovieEngineVector3.length(perpendicular(hips));
  return {
    measure: {
      success: true,
      period: profile.period,
      speed: radius * Math.abs(profile.at(profile.period / 4).rate) * AutoMovieEngineQuaternion.DEG2RAD,
    },
    profile,
    pivot,
    axis,
    opening,
    supports,
    admitEnd: (to): void => {
      if (to !== end) for (const reader of readers.values()) admitReader(reader, to);
    },
  };

  function admitReader(reader: IAutoMovieMotionHumanPropReader, to: number): void {
    const { motion, point, poseAt, mounted, worn, held } = reader.prop;
    if (!(reader.restsThrough?.(context.offset + to) ??
      (motion === undefined && point === undefined && poseAt === undefined &&
        mounted === undefined && worn === undefined && held === undefined)))
      refuseHolds();
  }

  function perpendicular(point: IAutoMovieVector3): IAutoMovieVector3 {
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      pivot,
    );
    return AutoMovieEngineVector3.subtract(
      offset,
      AutoMovieEngineVector3.scale(
        axis,
        AutoMovieEngineVector3.dot(axis, offset),
      ),
    );
  }
  function refuseHolds(): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "holds",
      value: holds,
      reason: "the displayed palms do not define the requested stationary horizontal hinge",
      fix: "establish one or two grips on a stationary horizontal bar first",
    });
  }
}
