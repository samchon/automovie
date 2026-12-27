import type {
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
} from "@automovie/interface";

import { edge } from "./edge";

/**
 * A moment at a share of the present pass of a cycle, counted from the phase of the
 * reader. Beyond 1 it lies in a pass after it, which ends with the cycle.
 *
 * @param passed Id of the pass end for a contact that may run into the next pass,
 *   or true to use the edges of the enclosing cycle.
 *   A calculated share uses the cycle itself. Without this option the share must
 *   stay within the present pass.
 * @param of Total of which the share is a part, such as the seconds of the pass. Absent, 1.
 */
export function shareOf(
  cycle: string,
  share: number | IAutoMovieNumberSum,
  passed?: string | true,
  of?: number | IAutoMovieNumberSum,
): IAutoMovieInstantReference {
  if (share === 0) return edge(cycle, "begin");
  if (share === 1 && of === undefined) return edge(cycle, "end");
  return {
    type: "between",
    from: edge(cycle, "begin"),
    to: edge(cycle, "end"),
    share,
    ...(of === undefined ? {} : { of }),
    ...(passed === undefined ? {} : typeof share !== "number" || of !== undefined || (passed === true && share > 1)
      ? { passed: "cycle" as const }
      : share > 1 && passed !== true ? { passed: { type: "instant", id: passed } as const } : {}),
  };
}
