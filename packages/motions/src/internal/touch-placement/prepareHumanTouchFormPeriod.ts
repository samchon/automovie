import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTouchForm,
} from "@automovie/interface";

import { HUMAN_TOUCH_FORM_FORMS } from "./HUMAN_TOUCH_FORM_FORMS";

/**
 * The seconds of one repetition of a kind on a body: the span's seconds, or
 * for a kind with a peak speed the period of a sine of the kind's travel at
 * that peak, `2 pi A / v`.
 * Parameter body: The body.
 * Parameter kind: The kind.
 * Returns: The reader of the seconds from the span's, from
 * `motionHumanTiming.seconds`.
 */
export function prepareHumanTouchFormPeriod(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  kind: IAutoMovieMotionHumanTouchForm.Kind,
): (duration: number) => number {
  const form: IAutoMovieMotionHumanTouchForm.IForm = HUMAN_TOUCH_FORM_FORMS[kind];
  if (form.speed === undefined) return (duration: number): number => duration;
  const period: number =
    (2 * Math.PI * form.travel * body.measure.hand) / form.speed;
  return (): number => period;
}
