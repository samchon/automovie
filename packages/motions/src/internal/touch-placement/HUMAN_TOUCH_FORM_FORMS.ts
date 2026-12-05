import type { IAutoMovieMotionHumanTouchForm } from "@automovie/interface";

/*
 * The kinds of a touch and how each moves in the region's surface frame: the
 * social touch gestures of Jung et al. 2017 (the corpus of social touch)
 * reduced to a lift off the surface along its normal (a tap, a pat), a travel
 * along it (a stroke, a rub, a scratch) or neither (a press, a squeeze, a
 * hold), with the repetition's length and the fingers' curl.
 *
 * A stroke moves at the pleasant-touch speed of Loken et al. 2009 (1 to 10
 * cm/s; the peak is set to 5 cm/s). The other periods and every amplitude are
 * provisional shares of the hand's length.
 */

/**
 * The forms (provisional apart from the stroke's speed): a tap lifts a
 * quarter hand in 0.3 s, a pat half a hand in 0.4 s, a rub travels a quarter
 * hand each way in 0.5 s, a scratch 8 % of a hand in 0.2 s with curled
 * fingers, a stroke a fifth of a hand each way at a 5 cm/s peak (Loken et al.
 * 2009), and a squeeze curls the fingers by 20 degrees.
 */
export const HUMAN_TOUCH_FORM_FORMS: Readonly<
  Record<
    IAutoMovieMotionHumanTouchForm.Kind,
    IAutoMovieMotionHumanTouchForm.IForm
  >
> = {
  tap: {
    lift: 0.25,
    travel: 0,
    period: { pause: "beat", scale: 0.75 },
    curl: 0,
  },
  pat: { lift: 0.5, travel: 0, period: "beat", curl: 0 },
  stroke: { lift: 0, travel: 0.2, period: "beat", speed: 0.05, curl: 0 },
  rub: {
    lift: 0,
    travel: 0.25,
    period: { pause: "beat", scale: 1.25 },
    curl: 0,
  },
  press: { lift: 0, travel: 0, period: "beat", curl: 0 },
  squeeze: { lift: 0, travel: 0, period: "beat", curl: 20 },
  hold: { lift: 0, travel: 0, period: "beat", curl: 0 },
  scratch: {
    lift: 0,
    travel: 0.08,
    period: { pause: "beat", scale: 0.5 },
    curl: 30,
  },
};
