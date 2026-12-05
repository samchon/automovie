import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { after as throwObjectAfter } from "./after";

/**
 * Cancel table: the thrower stands or walks once the follow-through ends, and
 * may catch what it threw from the release on.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  catchObject: [
    {
      window: { start: "release", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.1,
    },
  ],
  stand: [throwObjectAfter()],
  walk: [throwObjectAfter()],
};
