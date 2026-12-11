import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { walkCadenceStrikes } from "../walk-cadence/walkCadenceStrikes";
import { type IWalkTempoClock } from "./IWalkTempoClock";
import { type IWalkTempoStrike } from "./IWalkTempoStrike";
import { walkTempoEntrainment } from "./walkTempoEntrainment";
import { walkTempoStrikes } from "./walkTempoStrikes";

/**
 * Read the cue and phase correction for this sequence of heel strikes.
 *
 * @param context The current walk's cue, discipline and time origin.
 * @param planned The nominal action's events and duration.
 * @returns The two-way film clock, or null when the gait is unlocked.
 */
export function walkClockEntrainment(
  context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  >,
  planned: Pick<IAutoMovieMotionHumanActionPlan, "end" | "events">,
): IWalkTempoClock | null {
  if (context.params.cadence === undefined) return null;
  const strikes: IWalkTempoStrike[] = walkTempoStrikes(planned);
  const entrained = walkCadenceStrikes(
    context,
    context.params.cadence,
    strikes,
  );
  for (const warning of entrained.warnings ?? []) context.notice?.(warning);
  if (!entrained.success)
    for (const error of entrained.errors) context.notice?.(error);
  const times: number[] | null = entrained.value;
  return times === null
    ? null
    : (walkTempoEntrainment(
        strikes,
        times.map((time: number): number => time - context.offset),
      ) ?? null);
}
