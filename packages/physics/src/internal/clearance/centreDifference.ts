import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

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
  // The difference of two far origins or offsets can overflow before the other term cancels it.
  const overflows: boolean =
    AutoMovieGeometryMath.overflowsBinary64(translation) ||
    AutoMovieGeometryMath.overflowsBinary64(offset);
  if (!overflows) {
    const u = translation - b;
    const v = offset - y;
    const first = (b - (translation - u)) - (a + u);
    const second = (y - (offset - v)) - (x + v);
    return sum + (first + second);
  }
  // A term that overflowed before it came here has no place on the grid.
  if (
    AutoMovieGeometryMath.overflowsBinary64(a) ||
    AutoMovieGeometryMath.overflowsBinary64(b) ||
    AutoMovieGeometryMath.overflowsBinary64(x) ||
    AutoMovieGeometryMath.overflowsBinary64(y)
  )
    return sum;
  // Include one metre to recover the grid scale before the only rounding.
  const [from, to, left, right, unit] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([a, b, x, y, 1]);
  const exact = to! - from! + right! - left!;
  const magnitude = AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
    { significand: exact < 0n ? -exact : exact, exponent: 0 },
    { significand: unit!, exponent: 0 },
  );
  return exact < 0n ? -magnitude : magnitude;
}
