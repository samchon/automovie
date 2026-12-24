import type { IAutoMovieInstantReference } from "@automovie/interface";

import { edge } from "./edge";

/**
 * A moment at a share of the present pass of a cycle, counted from the phase of the
 * reader. Beyond 1 it lies in a pass after it, which ends with the cycle.
 *
 * @param passed Id of the instant at which the present pass of the reader ends. A member
 *   that names a share beyond 1 declares it, because the edges of a cycle name no other
 *   pass than the present one.
 */
export function shareOf(
  cycle: string,
  share: number,
  passed: string,
): IAutoMovieInstantReference {
  if (share === 0) return edge(cycle, "begin");
  if (share === 1) return edge(cycle, "end");
  if (share < 1)
    return { type: "between", from: edge(cycle, "begin"), to: edge(cycle, "end"), share };
  const whole: number = Math.floor(share);
  const ends = (later: number): IAutoMovieInstantReference => (later === 0
    ? edge(cycle, "end")
    : { type: "instant", id: passed, later });
  return share === whole
    ? ends(whole - 1)
    : {
        type: "between",
        from: ends(whole - 1),
        to: ends(whole),
        share: share - whole,
      };
}
