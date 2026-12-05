import type { IAutoMovieMotionHumanSabre } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_SABRE_FORM_STRIDE } from "./HumanSabreForm";

/**
 * Admit a mounted sabre's carry and charge: the carry has some length and the
 * charge's transition to the engage takes some time within one gallop stride
 * (`HumanSabreForm.STRIDE`).
 * Parameter params: The carry's seconds and the charge's transition.
 * When either has no length or the transition is longer
 * than a stride.
 */
export function humanSabreCharge(
  params: Pick<IAutoMovieMotionHumanSabre, "duration" | "transition">,
): void {
  AutoMovieMotionHumanRefusal.Bound.above("duration", params.duration, 0, "s");
  AutoMovieMotionHumanRefusal.Bound.above(
    "transition",
    params.transition,
    0,
    "s",
  );
  if (params.transition > HUMAN_SABRE_FORM_STRIDE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "transition",
      value: params.transition,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: HUMAN_SABRE_FORM_STRIDE,
        unit: "s",
      },
      reason: "a charge comes to the engage within one gallop stride",
      fix: `take the engage in at most ${HUMAN_SABRE_FORM_STRIDE} s`,
    });
}

export { humanSabreChargeEvents } from "./humanSabreChargeEvents";
