import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/** Integrate the free-tip displacement factor for a uniformly loaded cone. */
export function taperedTipCompliance(taper: number): number {
  // With q = 1 - taper and the change of variable in the slope integral,
  // compliance is the integral of u³ / (1 - q u) from 0 to 1.
  const q: number = 1 - taper;
  if (Math.abs(q) <= 0.25) {
    // Evaluate the logarithm's tail directly near the cylindrical limit.
    let sum: number = 0;
    for (let n: number = 27; n >= 4; --n) sum = 1 / n + q * sum;
    return sum;
  }
  return (-AutoMovieGeometryMath.log(taper) -
    q * (1 +
    q * (0.5 +
    q / 3))) /
    powBinary64(q, 4);
}
