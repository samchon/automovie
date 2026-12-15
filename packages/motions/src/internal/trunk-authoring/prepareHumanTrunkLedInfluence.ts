import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";

/**
 * The influence of a command that prepares a later movement, opened earlier by
 * the performer's anticipatory postural lead (`AutoMovieMotionHumanVariation.
 * anticipation`, longer for an elite): the rise opens at the served
 * movement's opening less the lead, never before the act's start nor after
 * the influence's own opening, and still reaches full weight where it did, so
 * the lead lengthens the ramp. Without `prepares` the influence is as given
 * and nothing is read.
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
  if (props.prepares === undefined) return { influence, variations: [] };
  const lead: IAutoMovieMotionHumanVariation.IAnticipated =
    AutoMovieMotionHumanVariation.anticipation(context, {});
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
    variations: lead.uses.slice(0, 1),
  };
}
