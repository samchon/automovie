import type {
  IAutoMovieFluidBudget,
  IAutoMovieFluidDomain,
} from "@automovie/interface";

import { fluidCourantNumber } from "../fluid-courant/fluidCourantNumber";

/**
 * Count one fluid domain's cells, faces, eight-byte state payload, step budget,
 * worst-case cell updates and most living drops, with its Courant number.
 */
export function fluidDomainBudget(
  domain: IAutoMovieFluidDomain,
): IAutoMovieFluidBudget {
  const cells: number = domain.grid.columns * domain.grid.rows;
  const faces: number =
    (domain.grid.columns + 1) * domain.grid.rows +
    domain.grid.columns * (domain.grid.rows + 1);
  let dropCap: number = 0;
  for (const { rate, lifetime } of domain.emitters)
    dropCap += Math.ceil(rate * lifetime);
  return {
    domain: domain.id,
    cells,
    faces,
    stateBytes: 8 * (cells + faces),
    maxSteps: domain.solver.maxSteps,
    worstCaseCellUpdates: cells * domain.solver.maxSteps,
    dropCap,
    courant: fluidCourantNumber(domain),
  };
}
