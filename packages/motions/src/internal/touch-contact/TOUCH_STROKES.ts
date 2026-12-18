import type { IAutoMovieMotionHumanTouchForm } from "@automovie/interface";

import type { ITouchStroke } from "./ITouchStroke";

/**
 * The kinds of touch, after the social touch gestures of Jung et al. 2017 (the
 * corpus of social touch).
 *
 * A stroke moves at 5 cm/s, inside the pleasant range of 1 to 10 cm/s (Loken et
 * al. 2009). The other numbers are provisional.
 */
export const TOUCH_STROKES: Readonly<
  Record<IAutoMovieMotionHumanTouchForm.Kind, ITouchStroke>
> = {
  tap: { lift: 0.25, seconds: 0.3, count: 3, hold: 0.4 },
  pat: { lift: 0.5, seconds: 0.4, count: 3, hold: 0.4 },
  stroke: { travel: 0.2, speed: 0.05, count: 1, hold: 0.4 },
  rub: { travel: 0.25, seconds: 0.5, count: 3, hold: 0.4 },
  scratch: { travel: 0.08, seconds: 0.2, curl: 30, count: 3, hold: 0.4 },
  press: { count: 1, hold: 1.2 },
  squeeze: { curl: 20, count: 1, hold: 1.2 },
  hold: { count: 1, hold: 1.2 },
};
