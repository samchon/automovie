import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";
import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import { humanQuadraticBandFactor } from "./humanQuadraticBandFactor";

/*
 * The initial ADMM factor for these scaled matrices, row step sizes and
 * proximal term. A fixed model keeps the factor it is given
 * (`IHumanQuadraticWorkspaceMemory.initialFactor`) and asks again only when
 * its bound classification changes rho. Adaptive factors and polishing belong
 * to their separate one-shot or persistent workspace owner.
 * Parameter s: The scaled program with this solve's bounds and weights.
 * Parameter rho: This solve's initial positive row step sizes.
 * Parameter sigma: The positive proximal term.
 * Returns: The immutable initial Cholesky factor.
 * For nonpositive or nonfinite parameters or a nonfinite
 * factor.
 */
export function humanQuadraticPreparationFactor(
  s: IHumanQuadraticBandScaled,
  rho: Float64Array,
  sigma: number,
): IHumanQuadraticWorkspaceFactor {
  if (sigma <= 0 || rho.length !== s.m)
    throw new RangeError("Quadratic step sizes must be positive");
  for (let r: number = 0; r < rho.length; ++r) {
    const value: number = rho[r]!;
    if (value <= 0)
      throw new RangeError("Quadratic step sizes must be positive");
  }
  const out: IHumanQuadraticWorkspaceFactor = humanQuadraticBandFactor(s, rho, sigma);
  return out;
}
