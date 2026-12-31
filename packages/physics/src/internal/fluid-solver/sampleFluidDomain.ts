import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { fluidDomainStep } from "./fluidDomainStep";
import { simulateFluidDomain } from "./simulateFluidDomain";

/**
 * Replay a fluid domain to the step of its fixed clock that {@link fluidDomainStep}
 * gives for a shot second.
 */
export function sampleFluidDomain(
  domain: IAutoMovieFluidDomain,
  time: number,
): IAutoMovieFluidState {
  return simulateFluidDomain(domain, fluidDomainStep(domain, time));
}
