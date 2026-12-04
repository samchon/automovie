import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IBackToBackContactWindow } from "./IBackToBackContactWindow";
import { BACK_TO_BACK_FRAME } from "./BACK_TO_BACK_FRAME";

/**
 * Admit two backs leaning on each other together: each window is when that back
 * bears, from its lean being ready to its relaxing, in shot seconds.
 *
 * Refuses on `with` when the partner's back sits up before this lean ends or
 * bears only after it is ready, by more than one 24 Hz frame, so this back
 * would lean on nothing; refuses on `hold` when this back is withdrawn more
 * than a frame before the partner's, which would leave the partner leaning on
 * nothing.
 */
export function backToBackTogether(
  mine: IBackToBackContactWindow,
  partner: IBackToBackContactWindow,
  action: string,
  hold: number,
): void {
  if (
    partner.relax < mine.relax - BACK_TO_BACK_FRAME ||
    partner.ready > mine.ready + BACK_TO_BACK_FRAME
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "with",
      value: action,
      reason: `the partner's back bears from ${partner.ready.toFixed(2)} s to ${partner.relax.toFixed(2)} s, but this lean bears on it from ${mine.ready.toFixed(2)} s to ${mine.relax.toFixed(2)} s, so it would lean on nothing`,
      fix: "lean and sit up together with the partner",
    });
  if (mine.relax < partner.relax - BACK_TO_BACK_FRAME)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "hold",
      value: hold,
      reason: `this back is withdrawn at ${mine.relax.toFixed(2)} s while the partner still leans on it until ${partner.relax.toFixed(2)} s`,
      fix: "hold the lean as long as the partner's",
    });
}
