import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/**
 * Checks that both components of a native clock are positive: a zero
 * numerator or denominator leaves no rational time to compare.
 */
export function validDeliveryRatio(
  ratio: IAutoMovieDeliveryContentAudit.Ratio,
): boolean {
  return ratio.every((value) => value > 0);
}
