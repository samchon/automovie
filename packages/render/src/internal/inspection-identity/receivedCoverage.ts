import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import type { IPlacedCheckIdentity } from "./IPlacedCheckIdentity";
import { RECEIVED_CHECK } from "./RECEIVED_CHECK";

/**
 * The optional coverage row of a rule's received contact evidence at this
 * clock: checked when measured or confirmed absent under complete observation,
 * unsupported with the producer's reason when the pair was unobservable.
 */
export function receivedCoverage(
  rule: IAutoMovieRenderObservePlacedSceneCheck,
  check: string,
  time: IAutoMovieInspectionDiagnostics.ITime | undefined,
): IAutoMovieInspectionDiagnostics.ICoverage | undefined {
  const touch: IAutoMovieRenderObservePlacedSceneCheck["observedContact"] =
    rule.observedContact;
  if (touch === undefined || touch.seconds !== time?.filmTime) return undefined;
  const identity: IPlacedCheckIdentity = {
    check: RECEIVED_CHECK,
    key: `${check}:${rule.key}`,
    required: false,
    ...(rule.paths === undefined ? {} : { paths: rule.paths }),
  };
  return !touch.success
    ? {
        ...identity,
        success: false,
        type: "unsupported",
        code: "contact-unobservable",
        reason: touch.reason,
      }
    : { ...identity, success: true };
}
