import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderSelectPlacedChecksRule } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksRule";
import type { IEnvelope } from "./IEnvelope";

/**
 * The observer envelope of a rule at a film second, with its received evidence
 * when the producer has some.
 */
export function envelope(
  rule: IAutoMovieRenderSelectPlacedChecksRule,
  seconds: number,
): IEnvelope {
  const observedContact: IAutoMovieRenderObservePlacedSceneCheck["observedContact"] = rule.contact?.(
    seconds,
  );
  return {
    key: rule.key,
    required: rule.required,
    ...(rule.paths === undefined ? {} : { paths: rule.paths }),
    ...(observedContact === undefined ? {} : { observedContact }),
  };
}
