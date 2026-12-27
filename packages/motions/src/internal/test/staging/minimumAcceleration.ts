/**
 * Least peak absolute acceleration between two positions in the stated seconds,
 * in coordinate units per second squared. No position or speed limits are assumed.
 *
 * With peak A and average acceleration d, the most displacement at those rates
 * comes from +A then -A, switching at (1 + d/A)/2 of the time. The opposite
 * order gives the least. Thus the absolute difference of the secant from the
 * mean rate is at most h(A² - d²)/(4A). Solve for A at equality.
 */
export function minimumAcceleration(h: number, from: number, to: number, startRate: number, endRate: number) {
  const secant = (to - from) / h;
  const d = (endRate - startRate) / h;
  const gap = Math.abs((secant - startRate) + (secant - endRate)) / h;
  return {
    fixed: gap + Math.sqrt(gap * gap + d * d),
    freeEnd: 2 * Math.abs(secant - startRate) / h,
    freeStart: 2 * Math.abs(secant - endRate) / h,
  };
}
