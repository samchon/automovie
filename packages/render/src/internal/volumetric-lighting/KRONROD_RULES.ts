import type { IKronrodPoint } from "./IKronrodPoint";

/**
 * The Gauss-Kronrod rules of 7 and of 15 points over [0, 1].
 *
 * Every second point is one of the Gauss rule of 3 or 7 points, so one set of
 * values gives a sum and a rougher one, whose difference bounds the error. The
 * sums are exact for polynomials up to degree 11 and 23, the rougher ones up to
 * 5 and 13.
 *
 * @reference R. Piessens, E. de Doncker-Kapenga, C. W. Überhuber, D. K. Kahaner, "QUADPACK", Springer, 1983: the points and weights of the pair of 15; A. S. Kronrod, "Nodes and Weights of Quadrature Formulas", 1965: that of 7
 */
export const KRONROD_RULES: readonly (readonly IKronrodPoint[])[] = [
  mirror([
    [0.9604912687080203, 0.1046562260264673, 0],
    [0.7745966692414834, 0.2684880898683334, 5 / 9],
    [0.4342437493468026, 0.4013974147759622, 0],
    [0, 0.4509165386584741, 8 / 9],
  ]),
  mirror([
    [0.9914553711208126, 0.0229353220105292, 0],
    [0.9491079123427585, 0.0630920926299786, 0.1294849661688697],
    [0.8648644233597691, 0.1047900103222502, 0],
    [0.7415311855993945, 0.1406532597155259, 0.2797053914892767],
    [0.5860872354676911, 0.1690047266392679, 0],
    [0.4058451513773972, 0.1903505780647854, 0.3818300505051189],
    [0.2077849550078985, 0.2044329400752989, 0],
    [0, 0.2094821410847278, 0.4179591836734694],
  ]),
];

/** The points of a rule over [-1, 1], stated for its right half, brought to [0, 1]. */
function mirror(
  half: readonly (readonly [number, number, number])[],
): readonly IKronrodPoint[] {
  return [
    ...half.map(([x, weight, rough]): IKronrodPoint => (
      { at: 0.5 - x / 2, weight: weight / 2, rough: rough / 2 }
    )),
    ...half.slice(0, -1).reverse().map(([x, weight, rough]): IKronrodPoint => (
      { at: 0.5 + x / 2, weight: weight / 2, rough: rough / 2 }
    )),
  ];
}
