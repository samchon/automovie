import { AutoMovieGeometryCounterRandomOperations, AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Evaluate the compiled-effect v1 stream from a pre-mixed `(seed, domain)` state.
 * Bit-for-bit identical to `effectValue`.
 */
export function effectValueFromDomain(
  domainState: number,
  index: number,
): number {
  return AutoMovieGeometryCounterRandomOperations.mulberry32Step(
    AutoMovieGeometryMath.mixSeed(index, domainState),
  ).value;
}
