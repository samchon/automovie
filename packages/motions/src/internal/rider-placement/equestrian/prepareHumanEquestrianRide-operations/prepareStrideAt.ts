import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IStrideWindow } from "./IStrideWindow";

/**
 * Locate the last begun cue track. Its phase reader owns the endpoint and gap
 * semantics.
 */
export function prepareStrideAt(
  strides: readonly IStrideWindow[],
): (t: number) => IStrideWindow | undefined {
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      strides.length,
      (i: number): number => strides[i]!.times[0]!,
    );
  return (t: number): IStrideWindow | undefined => strides[firstAfter(t) - 1];
}
