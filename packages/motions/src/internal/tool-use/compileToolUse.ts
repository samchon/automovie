import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

import type { IHumanPlanOver } from "../action-preparation/IHumanPlanOver";
import { compileMotionSummary } from "../motion-compiler/composition/compileMotionSummary";
import { compilePlacedMotion } from "../motion-compiler/composition/compilePlacedMotion";
import type { PlaceMotion } from "../motion-compiler/composition/PlaceMotion";

/**
 * Overlay planned tool cycles on their placed work clock. A carried wielder
 * keeps the tool arm over the carrier; a complete plan publishes its offers.
 */
export const compileToolUse: PlaceMotion = compilePlacedMotion({
  type: "fixed", phase: "work", merge: "placement", decisive: "motion", offers: "source",
  overlay(
    context: IAutoMovieMotionHumanActionContext,
    plan: IAutoMovieMotionHumanActionPlan,
    end: number,
  ): IHumanPlanOver | undefined {
    const side: AutoMovieHumanSide | undefined = plan.wields?.side;
    return context.carrier === undefined || side === undefined
      ? undefined
      : { name: "tool", channels: [`${side}Hand`, `${side}Arm`], start: 0, end };
  },
}, compileMotionSummary("base", { overlay: true }));
