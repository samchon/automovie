import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { prepareFluidDomainReplay } from "./prepareFluidDomainReplay";

/**
 * Replay a caller-admitted fluid domain from its authored depths and still
 * faces to one absolute step of its fixed clock, on the Arakawa C grid with
 * upwind continuity, a per-donor positivity limiter and explicit ledgers.
 *
 * @reference Arakawa and Lamb, Computational Design of the Basic Dynamical
 *   Processes of the UCLA General Circulation Model, Methods in Computational
 *   Physics 17, 1977: staggered C-grid placement of depths and face velocities.
 * @reference LeVeque, Finite Volume Methods for Hyperbolic Problems, Cambridge
 *   University Press, 2002: first-order upwind continuity and positivity limits.
 */
export function simulateFluidDomain(
  domain: IAutoMovieFluidDomain,
  step: number,
): IAutoMovieFluidState {
  // One read has no earlier state to return to.
  return prepareFluidDomainReplay(domain, { bytes: 0 })(step);
}
