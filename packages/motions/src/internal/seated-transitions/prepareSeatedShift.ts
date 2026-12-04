import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanShift,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { admitStationarySeat } from "../assisted-transitions/seat/admitStationarySeat";
import { expectHumanBase } from "../entry-support/expectHumanBase";
import { plan as shiftPlan } from "../foot-support/shift/plan";

/** Register a signed seat shift on the planner's own slide and hold clock. */
export function prepareSeatedShift(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanShift.IParams>,
): IAutoMovieMotionHumanPrepared {
  expectHumanBase(context, "seated");
  const plan: IAutoMovieMotionHumanActionPlan = shiftPlan(context);
  admitStationarySeat(context, plan.end);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "shift", length: plan.end, fixed: true, event: false }],
    }),
    base: prepareHumanPlan(planHumanAction(plan, context)),
    parts: [],
    family: "shift",
    decisive: "seatContact",
    interrupts: SHIFT_INTERRUPTS,
  });
}

const SHIFT_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "rise", window: { start: "seatContact", end: 1 }, blend: "deliberate" },
      { target: "shift", window: { start: "seatContact", end: 1 } },
    ],
  });
