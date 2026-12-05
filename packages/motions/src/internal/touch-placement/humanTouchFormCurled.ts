import type { IAutoMovieMotionHumanTouchForm } from "@automovie/interface";

import { HUMAN_TOUCH_FORM_FORMS } from "./HUMAN_TOUCH_FORM_FORMS";

/**
 * An effector read in the hand as a kind displays it: its fingers curled by
 * the kind's curl over its shape (`FORMS`), so a fingertip that a scratch
 * curls is laid on its region where the curled finger puts it, not where the
 * shape alone would. The effector itself when the kind curls nothing.
 * Parameter effector: The effector.
 * Parameter kind: The kind.
 * Returns: The effector with the kind's curl.
 */
export function humanTouchFormCurled<E extends IFingerCurl>(
  effector: E,
  kind: IAutoMovieMotionHumanTouchForm.Kind,
): E {
  const curl: number = HUMAN_TOUCH_FORM_FORMS[kind].curl;
  return curl === 0 ? effector : { ...effector, curl };
}

/**
 * How far a touch form curls the fingers.
 */
interface IFingerCurl {
  curl?: number;
}
