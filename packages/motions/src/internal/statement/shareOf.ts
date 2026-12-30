import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { IOwnNames } from "./IOwnNames";

/**
 * A moment at a share of the present pass of a cycle, counted from the phase of the
 * reader. Beyond 1 it lies in a pass after it, which ends with the cycle.
 *
 * @param passed Id of the pass end for a contact that may run into the next pass,
 *   or true to use the edges of the enclosing cycle.
 *   A calculated share uses the cycle itself. `undefined`, the share must stay within
 *   the present pass.
 * @param of Total of which the share is a part, such as the seconds of the pass. `undefined`, 1.
 */
export function shareOf(
  cycle: string,
  share: IAutoMovieStagingNumber,
  passed: string | true | undefined,
  of: IAutoMovieStagingNumber | undefined,
  { at, edge }: IOwnNames,
): IAutoMovieInstantReference {
  // A stated total must still resolve and be positive at the start of the pass.
  if (share === 0 && of === undefined) return edge(cycle, "begin");
  if (share === 1 && of === undefined) return edge(cycle, "end");
  return {
    type: "between",
    from: edge(cycle, "begin"),
    to: edge(cycle, "end"),
    share,
    ...(of === undefined ? {} : { of }),
    ...(passed === undefined
      ? {}
      : passed === true || typeof share !== "number" || of !== undefined
        ? { passed: "cycle" as const }
        : { passed: at(passed) }),
  };
}
