import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionPhasesCycleSpan,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * The cycle a span reads, refused as `participant` when the context reads no
 * entity or the entity publishes no such cycle, and its shares refused when
 * the span does not close after it opens.
 *
 * @param context The action's context, whose entities publish cycles.
 * @param axis The span's axis.
 * @param span The span.
 * @returns The cycle.
 */
export function readPhaseCycle(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  span: IAutoMovieMotionPhasesCycleSpan,
): IAutoMovieMotionCycle {
  if (span.end <= span.start)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${axis}.end`,
      value: span.end,
      feasible: {
        kind: "range",
        minimum: span.start,
        maximum: null,
        unit: "",
        open: "minimum",
      },
      reason: `the span closes at share ${span.end}, not after it opens at ${span.start}`,
      fix: "close the span at a cycle share above the one it opens at",
    });
  const found: IAutoMovieMotionCycle | undefined = context
    .entity?.(span.entity)
    .cycle(span.cycle);
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis,
      value: span,
      reason:
        context.entity === undefined
          ? "the action's context reads no entity"
          : `"${span.entity}" publishes no cycle "${span.cycle}"`,
      fix: "give the phase in seconds, or perform it beside an entity that publishes the cycle",
    });
  return found;
}
