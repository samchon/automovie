import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanTraceSection } from "./IHumanTraceSection";

/** Split at surface points adjacent to a lift and retain each section contact state. */
export function partitionHumanTracePath(
  points: readonly IAutoMovieVector3[],
  touch: number,
): IHumanTraceSection[] {
  const on: boolean[] = points.map(
    (p: IAutoMovieVector3): boolean => Math.abs(p.y) <= touch,
  );
  const cuts: number[] = [0];
  for (let k: number = 1; k + 1 < points.length; ++k)
    if (on[k]! && (!on[k - 1]! || !on[k + 1]!)) cuts.push(k);
  cuts.push(points.length - 1);
  return cuts.slice(1).map(
    (last: number, i: number): IHumanTraceSection => ({
      first: cuts[i]!,
      last,
      surface: on.slice(cuts[i]!, last + 1).every(
        (lies: boolean): boolean => lies,
      ),
    }),
  );
}
