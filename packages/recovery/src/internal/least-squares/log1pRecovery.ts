import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Evaluate `log(1 + x)` deterministically on every IEEE 754 binary64 host.
 *
 * Uses Kahan's identity `log(u) * (x / (u - 1))` with `u = 1 + x` so small
 * arguments retain full precision without calling host `Math.log1p`.
 */
export function log1pRecovery(x: number): number {
  const u: number = 1 + x;
  if (u === 1) return x;
  if (u === Infinity) return Infinity;
  return AutoMovieGeometryMath.log(u) * (x / (u - 1));
}
