import type {
  IAutoMovieSoftBodyState,
  IAutoMovieSoftCollider,
} from "@automovie/interface";

import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import type { IStepHistory } from "../step-history/IStepHistory";
import { prepareSimulateSoftBodyCore } from "./prepareSimulateSoftBodyCore";

/**
 * Prepare the replay of one admitted cloth domain without resolved moving
 * samples, read at an absolute fixed-clock step. Body capsules and a skin are
 * refused. Bound anchors use their static or rest targets. Domain admission
 * is the caller's responsibility. Forward reads continue the last successful
 * run. Earlier reads, and reads after a failed advance, replay from the nearest
 * state `history` keeps.
 */
export function prepareSimulateSoftBody(
  domain: ISoftBodyDomainOrCloth,
  state: string | null = null,
  history: IStepHistory = {},
): (step: number) => IAutoMovieSoftBodyState {
  // A domain that needs moving boundaries is refused where it is replayed.
  const unresolved: string | null = domain.colliders.some(
    (collider: IAutoMovieSoftCollider): boolean =>
      collider.kind === "body-capsule",
  )
    ? "body capsules"
    : "lattice" in domain && (domain.skin ?? null) !== null
      ? "its skin"
      : null;
  if (unresolved !== null)
    return (): never => {
      throw new Error(
        `soft body "${domain.id}" needs resolved moving boundaries for ${unresolved}`,
      );
    };
  const simulate: ReturnType<typeof prepareSimulateSoftBodyCore> =
    prepareSimulateSoftBodyCore(domain, state, history);
  return (step: number): IAutoMovieSoftBodyState => simulate(step, null);
}
