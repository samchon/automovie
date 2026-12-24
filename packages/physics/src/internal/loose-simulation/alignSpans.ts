import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseGrowth } from "./ILooseGrowth";
import { blendPoints } from "./blendPoints";
import { joinGrowth } from "./joinGrowth";

/**
 * Give every stored state the points that there are at the end.
 *
 * What was not born yet lies at the weighted mean of its origins, and what is there twice lies with
 * its other half. So a cut is closed until its second, and the number of points never changes.
 */
export function alignSpans(
  spans: readonly (readonly ILooseFrame[])[],
): IAligned {
  let after: ILooseGrowth | null = null;
  const out: ILooseFrame[][] = [];
  for (const frames of [...spans].reverse()) {
    const own: ILooseFrame[] = [];
    for (const frame of [...frames].reverse()) {
      const growth: ILooseGrowth | null = after;
      own.push(
        growth
          ? {
              ...frame,
              states: frame.states.map((state) => ({
                ...state,
                places: blendPoints(growth, state.places),
                speeds: blendPoints(growth, state.speeds),
              })),
            }
          : frame,
      );
      after = joinGrowth(frame.growth, after);
    }
    out.push(own.reverse());
  }
  return { spans: out.reverse(), growth: after };
}

/** Frames whose states all have the points of the last one. */
interface IAligned {
  readonly spans: readonly (readonly ILooseFrame[])[];

  /** Where these points come from in the mesh before the first frame, or `null` when nothing changed. */
  readonly growth: ILooseGrowth | null;
}
