import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IPhaseTimingAnchor } from "./IPhaseTimingAnchor";
import type { IPhaseTimingAxis } from "./IPhaseTimingAxis";
import { prepareCycleSpanSeconds } from "./prepareCycleSpanSeconds";
import { readPhaseCycle } from "./readPhaseCycle";

/**
 * A phase's anchor: a cycle span's or a pinned phase's, none for a length of
 * its own.
 *
 * A cycle span measures from the film second its phase opens at. A pinned
 * phase lasts until its pin, never negative, and is refused when it opens
 * after the pin.
 *
 * @param context The action's context.
 * @param axis The phase's length and axis.
 * @returns The anchor, or none.
 */
export function preparePhaseTimingAnchor(
  context: IAutoMovieMotionHumanActionContext,
  axis: IPhaseTimingAxis,
): IPhaseTimingAnchor | undefined {
  const length: IAutoMovieMotionHumanPhases.Length = axis.length;
  if (typeof length !== "object") return undefined;
  if (length.type === "cycle") {
    const spanned: (start: number) => number = prepareCycleSpanSeconds(
      axis.axis,
      length,
      readPhaseCycle(context, axis.axis, length),
    );
    const offset: number = context.offset;
    return {
      measure: (opening: number): number => spanned(offset + opening),
      check: (): void => {},
    };
  }
  if (length.type === "at")
    return {
      pin: length,
      measure: (opening: number): number =>
        Math.max(0, length.time - opening),
      check: (opening: number): void => {
        if (length.time < opening - 1e-9)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: axis.axis,
            value: length,
            feasible: {
              kind: "range",
              minimum: opening,
              maximum: null,
              unit: "s",
            },
            reason: `the phase is pinned to end at ${length.time} s but opens at ${opening} s`,
            fix: "pin the phase to a second after it opens, or shorten the phases before it",
          });
      },
    };
  return undefined;
}
