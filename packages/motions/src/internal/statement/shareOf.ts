import type { IAutoMovieInstantReference, IAutoMovieNumberSum } from "@automovie/interface";

import { edge } from "./edge";

/**
 * A moment at a share of the present pass of a cycle, counted from the phase of the
 * reader. Beyond 1 it lies in a pass after it, which ends with the cycle.
 *
 * @param passed Id of the pass end for a contact that may run into the next pass.
 *   A calculated share uses the cycle itself. Without this option the share must
 *   stay within the present pass.
 */
export function shareOf(
  cycle: string,
  share: number | IAutoMovieNumberSum,
  passed?: string,
): IAutoMovieInstantReference {
  if (share === 0) return edge(cycle, "begin");
  if (share === 1) return edge(cycle, "end");
  return {
    type: "between",
    from: edge(cycle, "begin"),
    to: edge(cycle, "end"),
    share,
    ...(passed === undefined ? {} : typeof share !== "number"
      ? { passed: "cycle" as const }
      : share > 1 ? { passed: { type: "instant", id: passed } as const } : {}),
  };
}
