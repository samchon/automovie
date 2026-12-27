import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * The binary exponent floor(log2(value)) for a positive finite binary64 value,
 * extracted directly from its IEEE 754 representation.
 */
export function binaryExponent(value: number): number {
  const { significand, exponent } = AutoMovieGeometryMath.decomposeFiniteBinary64(
    value,
  );
  return exponent + significand.toString(2).length - 1;
}
