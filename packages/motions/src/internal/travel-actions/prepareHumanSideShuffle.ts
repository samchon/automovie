import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../locomotion/AutoMovieMotionHumanLocomotion";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";

/** Move the leading foot sideways and recover the other into stance. */
export function prepareHumanSideShuffle(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ISideShuffle>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const { travel, leadSeconds, followSeconds, hold }: AutoMovieMotionHumanLocomotion.ISideShuffle =
    context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "lead" | "follow" | "hold" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lead", length: leadSeconds, fixed: true, event: false },
      { name: "follow", length: followSeconds, fixed: true },
      { name: "hold", length: hold ?? 0, fixed: true, event: false },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: TRAVEL_STAND_AT_END,
    decisive: "step1",
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanStep.shuffle(context, {
        phases,
        travel,
        start: "start",
        end: "follow",
        follow: { type: "step", start: "follow", end: "hold" },
      }),
    ],
  });
}
