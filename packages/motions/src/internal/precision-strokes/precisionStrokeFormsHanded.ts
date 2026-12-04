import type { AutoMovieHumanSide } from "@automovie/interface";
import type { IPrecisionStrokeFormsForm } from "./IPrecisionStrokeFormsForm";

/*
 * A stroke's handedness sign: +1 for the right hand's forehand, -1 for the
 * left's, each turned over for a backhand, whose other shoulder leads and
 * whose implement reaches and trunk turns the mirrored way.
 * Parameter form: The row's form.
 * Parameter side: The striking hand.
 * Returns: +1 or -1.
 */
export function precisionStrokeFormsHanded(form: IPrecisionStrokeFormsForm, side: AutoMovieHumanSide): number {
  return (side === "right" ? 1 : -1) * (form.backhand === true ? -1 : 1);
}
