import type { IAutoMovieMotionHumanTouchForm } from "@automovie/interface";

import type { IForm } from "./IForm";

/**
 * Each kind's lift and travel, hand lengths (provisional): a tap lifts a
 * quarter of the hand, a pat half; a stroke travels a fifth, a rub a quarter,
 * a scratch 0.08; a press, a squeeze and a hold rest still.
 */
export const FORMS: Readonly<Record<IAutoMovieMotionHumanTouchForm.Kind, IForm>> = {
  tap: { lift: 0.25, travel: 0, still: false },
  pat: { lift: 0.5, travel: 0, still: false },
  stroke: { lift: 0, travel: 0.2, still: false },
  rub: { lift: 0, travel: 0.25, still: false },
  press: { lift: 0, travel: 0, still: true },
  squeeze: { lift: 0, travel: 0, still: true },
  hold: { lift: 0, travel: 0, still: true },
  scratch: { lift: 0, travel: 0.08, still: false },
};
