import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring";

/** Keep the entering grip when repeating the same action at its end. */
export function prepareRepeatGripCut(family: string): IAutoMovieMotionHumanPreparedCuts {
  return AutoMovieMotionHumanCut.table({
    rows: [{ target: family, window: { start: 1, end: 1 }, keep: ["grip"] }],
  });
}
