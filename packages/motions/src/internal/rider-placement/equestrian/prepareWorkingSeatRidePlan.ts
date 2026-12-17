import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { Frame } from "./Frame";
import type { IWorkingSeatRideFixed } from "./IWorkingSeatRideFixed";
import type { IWorkingSeatRidePlanPlan } from "./IWorkingSeatRidePlanPlan";
import type { IWorkingSeatRidePlanWritten } from "./IWorkingSeatRidePlanWritten";
import type { WorkingSeatRideDesign } from "./WorkingSeatRideDesign";
import { prepareWorkingSeatRideSelect } from "./prepareWorkingSeatRideSelect";

/**
 * The native working-seat ride. It proposes torso articulation only when
 * keeping the original feet requires it. A complete actual pair judgement and
 * both actual sole positions admit a candidate.
 *
 * The plan keeps the original ride's end, events, contacts, holds and base.
 * Its posture reader hands out the selected candidate's immutable posture
 * record — a caller that changes it copies on write, as every posture read
 * is — so a posture whose goals carry a family's readers (functions a deep
 * clone cannot carry) serves, and `postureWithFrame` reads the same posture
 * with the carrier frame that placed it. From `fixedStart`, both read the
 * one sample prepared there.
 */
export function prepareWorkingSeatRidePlan(
  plan: IAutoMovieMotionHumanActionPlan,
  body: IAutoMovieMotionHumanBody,
  design: WorkingSeatRideDesign | undefined,
  frame: Frame,
  fixedStart: number | undefined,
): IWorkingSeatRidePlanPlan {
  const choose: ReturnType<typeof prepareWorkingSeatRideSelect> | undefined =
    design === undefined
      ? undefined
      : prepareWorkingSeatRideSelect(body, design);
  const select: Frame = choose === undefined
    ? frame
    : (t: number): IWorkingSeatRidePlanWritten => choose(frame(t));
  const fixed: IWorkingSeatRideFixed | undefined =
    fixedStart === undefined
      ? undefined
      : { start: fixedStart, sample: select(fixedStart) };
  const sample = (t: number): IWorkingSeatRidePlanWritten =>
    fixed !== undefined && t >= fixed.start ? fixed.sample : select(t);
  return {
    ...plan,
    ...(fixed === undefined ? {} : { still: { start: fixed.start, end: plan.end } }),
    posture: (t: number): IAutoMovieMotionHumanPosture => sample(t).posture,
    postureWithFrame: sample,
  };
}
