import type { IRecoveryLeastSquaresRules } from "../least-squares/IRecoveryLeastSquaresRules";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";

/**
 * Use a short trial for a hypothesis that can gain support. The length of
 * a normalised step is only a proposal, never a bound on any pixel error.
 * If support ties, the comparison needs the full cost or median.
 *
 * @param limitPx Largest error of a supporting point, in pixels.
 * @param support Number already in the drawn set.
 * @param population Number of observations.
 * @param prior Number supported by the incumbent, when present.
 */
export function ruleRecoveryHypothesis(
  limitPx: number,
  support: number,
  population: number,
  prior?: number,
): IRecoveryLeastSquaresRules {
  if (
    support === population ||
    support === prior ||
    limitPx / 100 <= RECOVERY_LEAST_SQUARES_RULES.step
  )
    return RECOVERY_LEAST_SQUARES_RULES;
  return { ...RECOVERY_LEAST_SQUARES_RULES, step: limitPx / 100 };
}
