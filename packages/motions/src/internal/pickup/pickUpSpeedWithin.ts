/**
 * Enclose the existing Horner evaluation over nonnegative unit intervals.
 * At each multiplication the lower endpoint uses the smaller argument
 * for a positive lower bound and the larger argument for a negative one.
 * The upper endpoint uses the opposite choices. Rounded add, multiply and
 * square root are monotone, so no tolerance or squared-limit rounding is
 * needed. Unresolved cells retain the exact stationary-point solver.
 */
export function pickUpSpeedWithin(
  coefficients: readonly number[], limit: number, squared: boolean,
): boolean {
  function speed(value: number): number {
    return squared ? Math.sqrt(Math.abs(value)) : Math.abs(value);
  }
  function covers(a: number, b: number, depth: number): boolean {
    let low: number = 0;
    let high: number = 0;
    for (let i: number = coefficients.length - 1; i >= 0; --i) {
      const term: number = coefficients[i]!;
      low = low * (low < 0 ? b : a) + term;
      high = high * (high < 0 ? a : b) + term;
    }
    if (speed(low) <= limit && speed(high) <= limit) return true;
    if (
      depth === 0 ||
      (low > 0 &&
      speed(low) > limit) ||
      (high < 0 &&
      speed(high) > limit)
    )
      return false;
    const middle: number = (a + b) / 2;
    return covers(a, middle, depth - 1) && covers(middle, b, depth - 1);
  }
  // At most 64 leaves. The budget changes only when to fall back.
  return covers(0, 1, 6);
}
