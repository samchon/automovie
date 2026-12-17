import type {
  AutoMovieHumanSex,
  IAutoMovieHumanBodyAnthropometry,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalProfile,
  IAutoMovieResult,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { createHumanBody } from "../../../internal/body-kinematics/createHumanBody";

/**
 * Prepares the body a performer's actions act on.
 *
 * Narrow its joints for an interval with `AutoMovieMotionHumanLimits.narrow`.
 */
export namespace AutoMovieMotionHumanBody {
  /**
   * Prepare a performer's body from a canonical rig and profile.
   *
   * Prepare it again after editing the rig or the profile.
   *
   * @param skeleton The canonical rig.
   * @param profile Its physical profile.
   * @param anthropometry The measures the person's generator resolved that the
   *   rig cannot give (`IAutoMovieHumanCanonicalBody.IBody.anthropometry`).
   * @param sex The person's sex; omit it for a rig with no human identity.
   * @returns The body.
   * @throws {RangeError} When the shoulder ranges cannot place the relaxed
   *   arms clear of the body in the quiet stance.
   */
  export function create(
    skeleton: IAutoMovieSkeleton,
    profile: IAutoMoviePhysicalProfile,
    anthropometry?: IAutoMovieHumanBodyAnthropometry,
    sex?: AutoMovieHumanSex,
  ): IAutoMovieMotionHumanBody {
    const prepared: IAutoMovieResult<
      IAutoMovieMotionHumanBody,
      IAutoMovieMotionError,
      null
    > = createResult(skeleton, profile, anthropometry, sex);
    if (!prepared.success)
      throw new RangeError(prepared.errors[0]?.reason ?? "The shoulders cannot support the relaxed stance");
    return prepared.value;
  }

  /**
   * Prepare a performer's body and report a refused quiet stance as data.
   *
   * @param skeleton The canonical rig.
   * @param profile Its physical profile.
   * @param anthropometry Optional measurements from the person's generator.
   * @param sex The person's sex, when the rig has a human identity.
   * @returns The body, or a finding for the shoulders' quiet stance.
   */
  export function createResult(
    skeleton: IAutoMovieSkeleton,
    profile: IAutoMoviePhysicalProfile,
    anthropometry?: IAutoMovieHumanBodyAnthropometry,
    sex?: AutoMovieHumanSex,
  ): IAutoMovieResult<IAutoMovieMotionHumanBody, IAutoMovieMotionError, null> {
    return createHumanBody(skeleton, profile, anthropometry, sex);
  }
}
