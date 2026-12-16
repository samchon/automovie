import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { stepShuffleResult } from "../step/stepShuffleResult";
import { prepareSideShuffleStep } from "./prepareSideShuffleStep";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";

/** Move the leading foot sideways and recover the other into stance. */
export function prepareHumanSideShuffle(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ISideShuffle>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const based: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!based.success) return based;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  const { travel, leadSeconds, followSeconds, hold }: AutoMovieMotionHumanLocomotion.ISideShuffle =
    context.params;
  const clock: IAutoMovieResult<IAutoMovieMotionHumanPhases<"start" | "lead" | "follow" | "hold" | "end">, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "lead", length: leadSeconds, fixed: true, event: false },
        { name: "follow", length: followSeconds, fixed: true },
        { name: "hold", length: hold ?? 0, fixed: true, event: false },
      ],
    },
  );
  if (!clock.success) return withContactWarnings(clock, based, planted);
  const phases: typeof clock.value = clock.value;
  return withContactWarnings(
    prepareSideShuffleStep(context, {
      clocks: [phases],
      // The shuffle steps from the entered stance, so it prepares after the base.
      get parts(): readonly ReturnType<typeof stepShuffleResult>[] {
        return [
          stepShuffleResult(context, {
            phases,
            travel,
            start: "start",
            end: "follow",
            follow: { type: "step", start: "follow", end: "hold" },
          }),
        ];
      },
      interrupts: TRAVEL_STAND_AT_END,
    }),
    based,
    planted,
    clock,
  );
}
