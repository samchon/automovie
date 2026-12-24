import type { ILooseCase } from "./ILooseCase";
import type { ILooseCut } from "./ILooseCut";
import type { ILooseSevered } from "./ILooseSevered";
import type { ILooseState } from "./ILooseState";
import { followEdges } from "./followEdges";
import { severMatters } from "./severMatters";
import { tearMatters } from "./tearMatters";

/**
 * Cut what an edge went through in a step, and tear what was drawn too far.
 *
 * Both follow from the step that was made, so they are read behind it. The next step begins with
 * what is left.
 *
 * @param from The state at the begin of the step.
 * @param to The state at its end.
 */
export function cutStep(
  one: ILooseCase,
  from: ILooseState,
  to: ILooseState,
  begin: number,
  end: number,
): ICutStep {
  const cuts: ILooseCut[][] = one.matters.map(() => []);
  const followed = followEdges(one, from.places, to, begin, end);
  for (const [matter, own] of followed.cuts.entries())
    cuts[matter].push(...own);
  for (const [matter, own] of tearMatters(one, to, end).entries())
    if (own) cuts[matter].push(own);
  const state: ILooseState = to.swept && followed.changed
    ? { ...to, swept: { ...to.swept, entries: followed.entries } }
    : to;
  if (cuts.every(({ length }) => length === 0)) return { state, severed: null };
  const severed: ILooseSevered | null = severMatters(one, state, cuts, end);
  if (!severed) return { state, severed };
  return {
    state: severed.state,
    severed: {
      ...severed,
      state: severed.state.swept
        ? {
            ...severed.state,
            swept: { ...severed.state.swept, entries: followed.settle(severed) },
          }
        : severed.state,
    },
  };
}

/** What a step has cut. Without a cut the state may still know more of the edges. */
interface ICutStep {
  readonly state: ILooseState;
  readonly severed: ILooseSevered | null;
}
