/** The hinge nearest upright in an admitted interval. */
export function clampClosestTrunkHinge(
  [low, high]: readonly [number, number],
): number {
  return Math.min(high, Math.max(low, 0));
}
