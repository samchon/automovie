import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

import { varyAnticipation as varyHumanAnticipation } from "../motion-compiler/variation/varyAnticipation";

/**
 * An influence opened earlier by the performer's anticipatory postural lead.
 *
 * The rise opens at the served movement's opening less the lead, never before
 * the act's start nor after the influence's own opening, and still reaches full
 * weight where it did, so the lead lengthens the ramp. An elite leads longer.
 * Without `prepares` the influence is as given and no lead is read. The reads
 * include what a declared peak was read from.
 */
export function prepareHumanTrunkLedInfluence(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    phases: { time(instant: string): number };
    prepares?: string;
  },
  influence: IAutoMovieMotionInfluence,
): {
  influence: IAutoMovieMotionInfluence;
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
} {
  const peak: readonly IAutoMovieMotionHumanVariation.IUse[] = influence.uses ?? [];
  if (props.prepares === undefined) return { influence, variations: peak };
  const lead: IAutoMovieMotionHumanVariation.IAnticipated =
    varyHumanAnticipation(context, {});
  const opens: number = Math.max(
    0,
    Math.min(influence.start, props.phases.time(props.prepares) - lead.posture),
  );
  return {
    influence: {
      ...influence,
      start: opens,
      rise: influence.start + influence.rise - opens,
    },
    // The posture lead's reading, which `anticipation` lists before the gaze's.
    variations: [...peak, ...lead.uses.slice(0, 1)],
  };
}
