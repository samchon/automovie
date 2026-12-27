import { AutoMovieGeometryBinary64Operations as Binary } from "@automovie/geometry";

/**
 * Subtract the origins before including the two rotated offsets. Equal
 * translations cancel even when either offset is below a world-space ulp.
 * Keep the low bits of each difference when the two terms nearly cancel.
 */
export function centreDifference(
  a: number, b: number, x: number, y: number,
): number {
  if (a === b) return y - x;
  if (x === y) return b - a;
  const translation = b - a;
  const offset = y - x;
  const sum = translation + offset;
  if ((translation < 0) === (offset < 0)) return sum;
  const u = translation - b;
  const v = offset - y;
  const first = (b - (translation - u)) - (a + u);
  const second = (y - (offset - v)) - (x + v);
  const difference = sum + (first + second);
  if (Number.isFinite(difference)) return difference;
  // An overflowing origin difference can still cancel a finite offset.
  // Include one metre to recover the grid scale before the only rounding.
  if (![a, b, x, y].every(Number.isFinite)) return sum;
  const [from, to, left, right, unit] = Binary.finiteBinary64Grid([a, b, x, y, 1]);
  const exact = to! - from! + right! - left!;
  const magnitude = Binary.roundDyadicQuotient(
    { significand: exact < 0n ? -exact : exact, exponent: 0 },
    { significand: unit!, exponent: 0 },
  );
  return exact < 0n ? -magnitude : magnitude;
}
