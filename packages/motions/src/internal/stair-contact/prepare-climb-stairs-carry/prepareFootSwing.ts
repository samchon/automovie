import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import { blend as humanSupportCarryBlend } from "../../carrier-support/human-support-carry/blend";
import type { FootCarry } from "./FootCarry";
import type { IBorne } from "./IBorne";

/**
 * A foot passing from one plant's carry to the next's over its swing.
 */
export function prepareFootSwing(before: IBorne, next: IBorne): FootCarry {
  const ease: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const span: number = next.start - before.end;
  return (ratio, anchor, now) =>
    ratio >= next.start
      ? next.carry(ratio, now)
      : humanSupportCarryBlend(
          before.carry(ratio, now),
          next.carry(ratio, now),
          anchor,
          ease((ratio - before.end) / span),
        );
}
