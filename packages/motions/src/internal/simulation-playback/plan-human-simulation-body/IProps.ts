import type {
  IAutoMoviePerformanceMode,
  IAutoMoviePhysicalProfile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanSimulationMember } from "../IHumanSimulationMember";
import type { IGrip as IBindHumanSimulationGripsGrip } from "../bind-human-simulation-grips/IGrip";
import type { IImpulse as IPlanHumanSimulationBodyImpulse } from "./IImpulse";

/**
 * What one performer's body is planned from.
 */
export interface IProps {
  /**
   * The simulated performers, in the window's order.
   */
  members: readonly Pick<IHumanSimulationMember, "subject">[];

  /**
   * The performer's place among them.
   */
  place: number;

  /**
   * The profile the window solves for the performer, welded as
   * `weldHumanSimulationProfile` welds it.
   */
  profile: IAutoMoviePhysicalProfile;

  /**
   * The window's mode.
   */
  mode: IAutoMoviePerformanceMode;

  /**
   * The sampled world segment poses, steps 0 to the interval count.
   */
  targets: readonly Record<string, IAutoMovieRigidTransform>[];

  /**
   * Every impulse of the window.
   */
  impulses: readonly IPlanHumanSimulationBodyImpulse[];

  /**
   * Every grip of the window.
   */
  grips: readonly IBindHumanSimulationGripsGrip[];

  /** The reciprocal grip components at a step, by performer. */
  groups: (step: number) => readonly (string | undefined)[];

  /**
   * Each simulated performer's release step, in the window's order; past the
   * interval count for one never released.
   */
  releases: readonly number[];

  /**
   * The step after the last the solver may own a segment; it and later steps
   * hand back.
   */
  end: number;
}
