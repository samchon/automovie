/**
 * Resolve the wall-normal reaction as a share of body weight.
 *
 * Floor reaction balances the body weight and the opposite tangential share.
 * Biscarini et al. (2020), Figure 1 and Equations 12?16,
 * doi:10.3390/app10093019.
 */
export function readWorkoutWallSitReaction(
  pressure: number,
  center: number,
  height: number,
): number {
  return height > 0 ? (pressure - center) / height : Infinity;
}
