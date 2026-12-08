import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { Frame } from "./Frame";
import type { IWorkingSeatRideFixed } from "./IWorkingSeatRideFixed";
import type { IWorkingSeatRidePlanPlan } from "./IWorkingSeatRidePlanPlan";
import type { IWorkingSeatRidePlanWritten } from "./IWorkingSeatRidePlanWritten";
import type { IWorkingSeatRideSample } from "./IWorkingSeatRideSample";
import type { WorkingSeatRideDesign } from "./WorkingSeatRideDesign";
import { prepareWorkingSeatRideSelect } from "./prepareWorkingSeatRideSelect";

/**
 * The native working-seat ride. It proposes torso articulation only when
 * keeping the original feet requires it. A complete actual pair judgement and
 * both actual sole positions admit a candidate.
 *
 * The plan keeps the original ride's end, events, contacts, holds and base.
 * Its posture reader hands out a fresh, mutable posture for every selected
 * candidate, and `postureWithFrame` reads the same posture with the carrier
 * frame that placed it. From `fixedStart`, both read the one sample prepared
 * there.
 */
export function prepareWorkingSeatRidePlan(
  plan: IAutoMovieMotionHumanActionPlan,
  body: IAutoMovieMotionHumanBody,
  design: WorkingSeatRideDesign,
  frame: Frame,
  fixedStart: number | undefined,
): IWorkingSeatRidePlanPlan {
  const select: (written: IWorkingSeatRidePlanWritten) => IWorkingSeatRideSample =
    prepareWorkingSeatRideSelect(body, design);
  const fixed: IWorkingSeatRideFixed | undefined =
    fixedStart === undefined
      ? undefined
      : { start: fixedStart, sample: select(frame(fixedStart)) };
  const sample = (t: number): IWorkingSeatRideSample =>
    fixed !== undefined && t >= fixed.start ? fixed.sample : select(frame(t));
  const owned = (read: IWorkingSeatRideSample): IAutoMovieMotionHumanPosture =>
    read === fixed?.sample || read.selected === true
      ? structuredClone(read.posture)
      : read.posture;
  return {
    end: plan.end,
    events: plan.events,
    contacts: plan.contacts,
    ...(plan.holds !== undefined ? { holds: plan.holds } : {}),
    base: plan.base,
    posture: (t: number): IAutoMovieMotionHumanPosture => owned(sample(t)),
    postureWithFrame: (t: number): IWorkingSeatRidePlanWritten => {
      const read: IWorkingSeatRideSample = sample(t);
      return {
        posture: owned(read),
        frame: read === fixed?.sample ? structuredClone(read.frame) : read.frame,
      };
    },
  };
}
