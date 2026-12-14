import { AutoMovieCoreMath } from "@automovie/core";

/**
 * The least offset that clears, bisected between one that does not and one
 * that does; none where the two do not stand so.
 *
 * Delegates the bracketed bisection to `AutoMovieCoreMath.bracketedBisection`
 * (SciPy `scipy/optimize/Zeros/bisect.c:bisect`, BSD-3-Clause).
 */
export function bisectCatchSphereHandOffset(
  signed: (offset: number) => number,
  within: number,
  beyond: number,
): number | undefined {
  if (signed(within) >= 0 || signed(beyond) < 0) return undefined;
  return AutoMovieCoreMath.bracketedBisection(
    (offset: number): boolean => signed(offset) < 0,
    within,
    beyond,
    1e-8,
    "upper",
  );
}
