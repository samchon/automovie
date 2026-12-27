import type {
  IAutoMovieRecoveryCameraMapBudget,
} from "./IAutoMovieRecoveryCameraMapBudget";

/**
 * Limits for repeated camera registration. The inherited controls cover
 * observations and individual fitting stages. Growth ends when no view can be
 * added, when the caller cancels or when a total below is spent. The totals
 * hold for all components of the run. They stop it at the same step on every
 * machine, keep the views registered so far and leave the others untried.
 */
export interface IAutoMovieRecoveryCameraSceneBudget extends IAutoMovieRecoveryCameraMapBudget {
  /**
   * Maximum supplied source count. Without it, any number of views.
   *
   * @minimum 2
   * @multipleOf 1
   */
  maxViews?: number | undefined;

  /**
   * Maximum view pairs measured to find where a component starts, those with
   * most shared tracks first. Without it, all pairs with enough tracks.
   *
   * @minimum 1
   * @multipleOf 1
   */
  maxSeedPairs?: number | undefined;

  /**
   * Total registrations of a further view, refused ones included. Without it,
   * as many as the scene needs.
   *
   * @minimum 1
   * @multipleOf 1
   */
  maxCameraAttempts?: number | undefined;

  /**
   * Total three-point proposals of all registrations. The registration that
   * reaches it uses what is left. Without it, `maxResectionTrials` for each.
   *
   * @minimum 1
   * @multipleOf 1
   */
  maxTotalResectionTrials?: number | undefined;

  /**
   * Total points solved for during growth, retries and refusals included.
   * Without it, as many as the tracks give.
   *
   * @minimum 1
   * @multipleOf 1
   */
  maxTriangulations?: number | undefined;

  /**
   * Total joint fits, those of the first pair and refused ones included.
   * Without it, as many as the scene needs.
   *
   * @minimum 1
   * @multipleOf 1
   */
  maxJointFits?: number | undefined;
}
