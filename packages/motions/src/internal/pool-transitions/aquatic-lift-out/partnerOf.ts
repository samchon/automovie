import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";

/**
 * The named partner's subject id, or a refusal.
 */
export function partnerOf(context: AquaticPostureContext): string {
  const partner: string | undefined = context.params.partner;
  if (partner === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: null,
      reason:
        "a lift-out joins a rescuer on the deck and a victim in the water",
      fix: "name the victim in partner",
    });
  return partner;
}
