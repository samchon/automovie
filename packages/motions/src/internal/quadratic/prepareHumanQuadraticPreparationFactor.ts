import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import type { prepareHumanQuadraticBandFactor } from "./prepareHumanQuadraticBandFactor";

/**
 * The initial ADMM factor for these scaled matrices, row step sizes and
 * proximal term. A solve asks again only when its bound classification
 * changes rho. Adaptive factors and polishing are made by their own readers.
 *
 * @param s The scaled program with this solve's bounds and weights.
 * @param sigma The positive proximal term.
 * @param factor The factor preparation shared with adaptive steps.
 * @returns The reader of the immutable initial Cholesky factor from this
 *   solve's initial positive row step sizes.
 * @throws {RangeError} For a nonpositive proximal term or step size, or step
 *   sizes of another row count.
 */
export function prepareHumanQuadraticPreparationFactor(
  s: Pick<IHumanQuadraticBandScaled, "m">,
  sigma: number,
  factor: ReturnType<typeof prepareHumanQuadraticBandFactor>,
): (rho: Float64Array) => IHumanQuadraticWorkspaceFactor {
  return (rho: Float64Array): IHumanQuadraticWorkspaceFactor => {
    if (sigma <= 0 || rho.length !== s.m)
      throw new RangeError("Quadratic step sizes must be positive");
    for (let r: number = 0; r < rho.length; ++r) {
      const value: number = rho[r]!;
      if (value <= 0)
        throw new RangeError("Quadratic step sizes must be positive");
    }
    return factor(rho);
  };
}
