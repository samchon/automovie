import type { IAutoMovieFormationCadenceSegment } from "@automovie/interface";

import type { IAutoMovieRenderFormationCadence } from "../../scene/IAutoMovieRenderFormationCadence";
import type { IAutoMovieRenderFormationCycle } from "../../scene/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/IAutoMovieRenderFormationCycleTake";

/*
 * Fold one unit's cue segments into the cycles its members have turned over.
 *
 * The two accumulators are what a member needs and all it needs: everyone in a
 * unit covers the unit's travel, while a turn carries a member over ground
 * proportional to its own distance from the pivot, so the outer file of a
 * wheeling unit steps as many times as the ground under it requires and the
 * inner file steps fewer. A member composes them from its own radius.
 *
 * Segments are folded rather than sampled because stride belongs to the take:
 * where a unit walks one cue and runs the next, the second cue's ground is
 * counted in the second cue's strides. That is also what keeps a change of
 * action from jumping the cycle, since everything already turned over stays
 * turned over.
 *
 * A take that carries a body nowhere is played on its own period instead, which
 * is the difference between a crowd standing at ease and a crowd frozen. This
 * integration uses the bake's stride estimate; it does not prove exact foot
 * contact or no-slip motion for arbitrary gait paths.
 */
export function formationCycleCadence(
  cycle: Pick<IAutoMovieRenderFormationCycle, "takes" | "fallback">,
  segments: readonly IAutoMovieFormationCadenceSegment[],
): IAutoMovieRenderFormationCadence {
  return segments.reduce(prepareFormationCadenceSegment(cycle), {
    take: cycle.fallback,
    advance: 0,
    turn: 0,
  });
}

/** Prepare the cadence fold for one tier's fixed takes. */
export function prepareFormationCadenceSegment(
  cycle: Pick<IAutoMovieRenderFormationCycle, "takes" | "fallback">,
): (
  previous: IAutoMovieRenderFormationCadence,
  segment: IAutoMovieFormationCadenceSegment,
) => IAutoMovieRenderFormationCadence {
  const { takes, fallback } = cycle;
  return ({ advance, turn }, segment) => {
    const take: IAutoMovieRenderFormationCycleTake =
      (segment.gait === null ? undefined : takes.get(segment.gait)) ?? fallback;
    if (take.strideMeters > 0) {
      advance += segment.distance / take.strideMeters;
      turn += segment.turn / take.strideMeters;
    } else advance += segment.seconds / take.periodSeconds;
    return { take, advance, turn };
  };
}
