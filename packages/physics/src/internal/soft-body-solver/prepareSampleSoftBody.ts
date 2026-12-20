import type { IAutoMovieSoftBodyState } from "@automovie/interface";

import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import type { IStepHistory } from "../step-history/IStepHistory";
import { prepareSimulateSoftBody } from "./prepareSimulateSoftBody";
import { prepareSoftBodyStepAt } from "./prepareSoftBodyStepAt";

/**
 * Prepare the static cloth trajectory, sampled at a shot second by snapping to
 * its fixed-clock step. Negative time samples rest. This public sampling API
 * currently has no production/viewer caller.
 */
export function prepareSampleSoftBody(
  domain: ISoftBodyDomainOrCloth,
  state: string | null = null,
  history: IStepHistory = {},
): (t: number) => IAutoMovieSoftBodyState {
  const stepAt: (t: number) => number = prepareSoftBodyStepAt(domain);
  const simulate: (step: number) => IAutoMovieSoftBodyState =
    prepareSimulateSoftBody(domain, state, history);
  return (t: number): IAutoMovieSoftBodyState => simulate(stepAt(t));
}
