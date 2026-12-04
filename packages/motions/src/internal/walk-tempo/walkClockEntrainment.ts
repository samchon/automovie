import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { type IWalkTempoClock } from "./IWalkTempoClock";
import { type IWalkTempoStrike } from "./IWalkTempoStrike";
import { walkCadenceStrikes } from "../walk-cadence/walkCadenceStrikes";
import { walkTempoEntrainment } from "./walkTempoEntrainment";
import { walkTempoStrikes } from "./walkTempoStrikes";

/*
 * Read the cue and phase correction for this sequence of heel strikes.
 * Parameter context: The current walk's cue, discipline and time origin.
 * Parameter planned: The nominal action's events and duration.
 * Returns: The two-way film clock, or null when the gait is unlocked.
 */
export function walkClockEntrainment(
  context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  >,
  planned: Pick<IAutoMovieMotionHumanActionPlan, "end" | "events">,
): IWalkTempoClock | null {
  if (context.params.cadence === undefined) return null;
  const strikes: IWalkTempoStrike[] = walkTempoStrikes(planned);
  const times: number[] | null = walkCadenceStrikes(
    context,
    context.params.cadence,
    strikes,
  );
  return times === null
    ? null
    : (walkTempoEntrainment(
        strikes,
        times.map((time: number): number => time - context.offset),
      ) ?? null);
}
