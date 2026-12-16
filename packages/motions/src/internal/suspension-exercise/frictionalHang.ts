import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { readHumanActionPlan } from "../action-preparation/readHumanActionPlan";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { UP } from "../reference-frames/UP";
import type { IHangRubbing } from "./IHangRubbing";
import { hangFrictionBone } from "./hangFrictionBone";
import { hangHoldPart } from "./hangHoldPart";

/**
 * A hang plan checked against its holds' friction cones: each stretch in which
 * a window of a hold that states a friction carries the body alone, with no
 * other window of the plan bearing beside it, is read at its middle, and the
 * line from the effector to the hips there must lean off the hold's outward
 * normal by no more than `atan(friction)`.
 * Parameter context: The act's context.
 * Parameter props: The hang.
 * Parameter plan: The planned hang.
 * Returns: The plan or the holds outside their friction cones.
 */
export function frictionalHang(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
  plan: IAutoMovieMotionHumanActionPlan,
): IAutoMovieResult<IHumanPlan, IAutoMovieMotionError, null> {
  function place(warnings: readonly IAutoMovieMotionError[]): ReturnType<typeof frictionalHang> {
    const placed: ReturnType<typeof readHumanActionPlan> = readHumanActionPlan(
      plan,
      context,
    );
    const all: readonly IAutoMovieMotionError[] = [
      ...warnings,
      ...(placed.warnings ?? []),
    ];
    const findings: Pick<typeof placed, "warnings"> = all.length === 0
      ? {}
      : { warnings: all };
    return placed.success
      ? { ...placed, ...findings }
      : { ...placed, ...findings, value: null };
  }
  // A hang whose holds state no friction has no cone to check.
  if (
    props.stances.every(
      (stance: IAutoMovieMotionHumanBase.IHangStance<string>): boolean =>
        stance.holds.every(
          (hold: IAutoMovieMotionHumanBase.IHold): boolean =>
            hold.friction === undefined,
        ),
    )
  )
    return place([]);
  const instants: readonly number[] = props.stances.map(
    (stance: IAutoMovieMotionHumanBase.IHangStance<string>): number =>
      props.phases.time(stance.time),
  );
  // A stance makes its contacts after the previous stance's instant and by its
  // own, as the support law spans each stance; the last spans to the end.
  const rubbing: readonly IHangRubbing[] = props.stances.flatMap(
    (
      stance: IAutoMovieMotionHumanBase.IHangStance<string>,
      i: number,
    ): IHangRubbing[] =>
      stance.holds.flatMap(
        (hold: IAutoMovieMotionHumanBase.IHold, j: number): IHangRubbing[] =>
          hold.friction === undefined
            ? []
            : [
                {
                  from: i === 0 ? -Infinity : instants[i - 1]!,
                  to: i === instants.length - 1 ? Infinity : instants[i]!,
                  part: hangHoldPart(hold.effector),
                  bone: hangFrictionBone(hold.effector),
                  friction: hold.friction,
                  target: hold.target,
                  axis: `stances[${i}].holds[${j}].friction`,
                },
              ],
      ),
  );
  // Each stretch to read: the rubbing hold it bears and its middle second.
  const reads: (readonly [hold: number, middle: number])[] = [];
  for (const window of plan.contacts) {
    if (window.kind === "grip") continue;
    // The rubbing hold this window bears: its part's in the stance that made
    // the contact, the one spanning the window's start; it is kept after that
    // stance's instant until released. A frictionless hold there (the floor)
    // rubs nothing.
    const made: number = window.start * plan.end;
    const hold: number = rubbing.findIndex(
      (next: IHangRubbing): boolean =>
        next.part === window.part && next.from < made && made <= next.to,
    );
    // A seat bears the pelvis itself: no limb leans off its normal.
    if (hold === -1 || rubbing[hold]!.bone === undefined) continue;
    // While another window bears beside it (a grip, the other foot on the
    // floor), the load divides between them and the line to the hips is no
    // longer this effector's force: only the stretches it bears alone are read.
    let alone: (readonly [number, number])[] = [[window.start, window.end]];
    for (const other of plan.contacts) {
      if (other === window || other.end <= other.start) continue;
      alone = alone.flatMap(
        ([start, end]: readonly [number, number]): (readonly [number, number])[] =>
          [
            [start, Math.min(end, other.start)] as const,
            [Math.max(start, other.end), end] as const,
          ].filter(
            ([from, to]: readonly [number, number]): boolean => to > from,
          ),
      );
    }
    for (const [start, end] of alone)
      reads.push([hold, ((start + end) / 2) * plan.end]);
  }
  if (reads.length === 0) return place([]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
  );
  // Each read hold's frame reader, prepared at its first read.
  const frames: (
    | ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>
    | undefined
  )[] = [];
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  for (const [hold, middle] of reads) {
    const own: IHangRubbing = rubbing[hold]!;
    const frame: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> =
      (frames[hold] ??= AutoMovieMotionHumanFrame.prepareAt(context, {
        target: own.target,
      }))(middle);
    warnings.push(...(frame.warnings ?? []));
    if (!frame.success) {
      errors.push(...frame.errors);
      continue;
    }
    const bones: IAutoMovieResolvedBones = posed(
      resolve(plan.posture(middle)).pose,
    );
    const line: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      bones[AutoMovieCoreBoneIndex.hips]!.worldPosition,
      bones[own.bone!]!.worldPosition,
    );
    const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      frame.value.rotation,
      UP,
    );
    const along: number = AutoMovieCoreVector3.dot(line, normal);
    const across: number = AutoMovieCoreVector3.length(
      AutoMovieCoreVector3.subtract(
        line,
        AutoMovieCoreVector3.scale(normal, along),
      ),
    );
    const lean: number = (Math.atan2(across, along) * 180) / Math.PI;
    if (along <= 0 || across / along > own.friction)
      errors.push(toHumanMotionError({
        kind: "base",
        axis: own.axis,
        value: own.friction,
        feasible: {
          kind: "range",
          minimum: across / Math.max(along, Number.MIN_VALUE),
          maximum: null,
          unit: "",
        },
        reason: `the ${own.part} leans ${lean.toFixed(1)} degrees off its hold's normal, outside its friction cone of ${((Math.atan(own.friction) * 180) / Math.PI).toFixed(1)} degrees`,
        fix: "set the hold nearer under the hips, or bear on a rougher surface",
      }, context.offset + middle, frame.value.position));
  }
  const notices: Pick<ReturnType<typeof frictionalHang>, "warnings"> =
    warnings.length === 0 ? {} : { warnings };
  return errors.length === 0
    ? place(warnings)
    : { success: false, value: null, errors, ...notices };
}
