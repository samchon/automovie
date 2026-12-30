import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Evaluate the compiled-effect v1 stream from a pre-mixed `(seed, domain)` state.
 * Bit-for-bit identical to `effectValue`.
 */
export function effectValueFromDomain(
  domainState: number,
  index: number,
): number {
  let state: number = AutoMovieGeometryMath.mixSeed(index, domainState);
  state = (state + 0x6d2b79f5) >>> 0;
  let output: number = state;
  output = Math.imul(output ^ (output >>> 15), output | 1);
  output ^= output + Math.imul(output ^ (output >>> 7), output | 61);
  return ((output ^ (output >>> 14)) >>> 0) / 4_294_967_296;
}
