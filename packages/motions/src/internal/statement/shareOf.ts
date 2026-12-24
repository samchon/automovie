import type { IAutoMovieInstantReference } from "@automovie/interface";

import { edge } from "./edge";

/**
 * A moment at a share of the present pass of a cycle, counted from the phase of the
 * reader. From 1 on it lies in the pass after it, which ends with the cycle.
 */
export function shareOf(cycle: string, share: number): IAutoMovieInstantReference {
  const later: number = Math.floor(share);
  const rest: number = share - later;
  const begin: IAutoMovieInstantReference = later === 0 ? edge(cycle, "begin") : edge(cycle, "begin", later);
  return rest === 0 ? begin : { type: "between", from: begin, to: later === 0 ? edge(cycle, "end") : edge(cycle, "end", later), share: rest };
}
