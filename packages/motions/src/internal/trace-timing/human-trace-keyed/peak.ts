import { AutoMovieEngineMath } from "@automovie/engine";

import { derivative } from "./derivative";

/** The continuous absolute peak occurs at an endpoint or a stationary point. */
export function peak(coefficients: readonly number[]): number {
  const roots: number[] = AutoMovieEngineMath.polynomialUnitRoots(
    derivative(coefficients),
  );
  return Math.max(...[0, ...roots, 1].map((u: number): number => Math.abs(
    coefficients.reduceRight((value: number, coefficient: number): number => value * u + coefficient, 0),
  )));
}
