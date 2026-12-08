import type { IAutoMovieVector3 } from "@automovie/interface";

import { WALK_REACH_CLAIM } from "../../locomotion/WALK_REACH_CLAIM";
import type { ISide } from "./ISide";
import { lowered } from "./lowered";

/**
 * A foot claims its stance's lowering, or `walkReach.CLAIM` under none when it
 * has no share in the lowering being solved.
 */
export function claim(
  short: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
  side: ISide,
  shares: boolean,
  drop: number,
): number {
  if (side.named !== undefined) return side.named;
  if (!shares) return -WALK_REACH_CLAIM;
  return short(
    side.joint,
    side.stance(lowered(side, drop), side.pitch).end.ankle,
  );
}
