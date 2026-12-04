import type { IAutoMovieRecoveryChartFitRows } from "@automovie/interface";

/*
 * Stream one position row and its optional two physical-gradient rows. Signed
 * derivative Bernstein weights are linear observations of coefficients, not
 * additional point positions. Physical operators already contain the leaf
 * parameter scales and the declared millimetre exchange length. No derivative
 * target is restricted to the position enclosure. Row mass is measured in the
 * same arithmetic so a solver can translate position coordinates without
 * subtracting its origin from an unscaled derivative target.
 * An out-of-chart position or a zero directional operator throws when its row
 * is requested. Previously yielded rows and their target references stay
 * unchanged.
 */
export function* streamRecoveryChartFitRows(
  sample: IAutoMovieRecoveryChartFitRows.ISample,
): Generator<IAutoMovieRecoveryChartFitRows.IRow, void, void> {
  if (sample.u < 0 || sample.u > 1 || sample.v < 0 || sample.v > 1)
    throw new Error("Unit-chart position observations are required");
  function basis(t: number): number[] {
    return [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t ** 2 * (1 - t), t ** 3];
  }
  function derivative(t: number): number[] {
    return [
      -3 * (1 - t) ** 2,
      3 * (1 - t) * (1 - 3 * t),
      3 * t * (2 - 3 * t),
      3 * t ** 2,
    ];
  }
  const u: number[] = basis(sample.u),
    v: number[] = basis(sample.v),
    du: number[] = derivative(sample.u),
    dv: number[] = derivative(sample.v);
  const position: number[] = Array.from(
    { length: 16 },
    (_: unknown, id: number): number => u[id % 4]! * v[Math.floor(id / 4)]!,
  );
  yield {
    kind: "position",
    coefficients: position,
    targetMm: sample.pointMm,
    mass: position.reduce(
      (sum: number, value: number): number => sum + value,
      0,
    ),
  };
  if (sample.physicalJet) {
    if (sample.physicalJet.directions.length !== 2)
      throw new Error(
        "A physical tangent frame requires exactly two directional observations",
      );
    for (const direction of sample.physicalJet.directions) {
      if (direction.du === 0 && direction.dv === 0)
        throw new Error("Nonzero physical directional operators are required");
      const coefficients: number[] = Array.from(
        { length: 16 },
        (_: unknown, id: number): number =>
          direction.du * du[id % 4]! * v[Math.floor(id / 4)]! +
          direction.dv * u[id % 4]! * dv[Math.floor(id / 4)]!,
      );
      const mass: number = coefficients.reduce(
        (sum: number, value: number): number => sum + value,
        0,
      );
      yield {
        kind: "physical-gradient",
        coefficients,
        targetMm: direction.targetMm,
        mass,
      };
    }
  }
}
