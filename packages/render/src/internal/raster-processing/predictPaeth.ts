/**
 * The Paeth predictor of PNG filter type 4 (PNG specification, third edition,
 * §9.4): of the left, upper and upper-left bytes, the one nearest their linear
 * estimate `left + up - corner`, ties going to left, then up.
 */
export function predictPaeth(left: number, up: number, corner: number): number {
  const estimate: number = left + up - corner;
  const toLeft: number = Math.abs(estimate - left);
  const toUp: number = Math.abs(estimate - up);
  const toCorner: number = Math.abs(estimate - corner);
  if (toLeft <= toUp && toLeft <= toCorner) return left;
  if (toUp <= toCorner) return up;
  return corner;
}
