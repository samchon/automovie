import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanCustody } from "./IHumanCustody";
import { beginHumanCustodySelection as initial } from "./beginHumanCustodySelection";
import { carrySelectedHumanCustodyGrip as carry } from "./carrySelectedHumanCustodyGrip";
import { humanCustodyTakesOpening as takesOpening } from "./humanCustodyTakesOpening";

/** Select custody from grips still supplied by the placement schedule. */
export function selectHumanCustody(
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  t: number,
  takeSocket: boolean,
  takeHand: boolean = false,
): IHumanCustody {
  const has: IHumanCustody = initial(grips, -Infinity, -1);
  for (const [i, grip] of grips.entries()) {
    const start: number = grip.start;
    if (start > t || (start === t && !takesOpening(grip, takeSocket, takeHand)))
      continue;
    if (start < t) has.since = Math.max(has.since, start);
    if (t <= grip.end) carry(has, grip, i);
    else if (has.released === undefined || grip.end >= has.released.end) {
      has.released = grip;
      has.places.released = i;
    }
  }
  return has;
}
