import type {
  IAutoMovieRecoveryImageLoft,
  IAutoMovieRecoveryImageLoftBudget,
  IAutoMovieRecoveryImageRealization,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoverySupportLoft,
  IAutoMovieRecoverySupportLoftBudget,
  IAutoMovieRecoverySupportRealization,
} from "../internal/contracts";

import {
  compileRecoveryImageLoft,
} from "../internal/loft-compilation/compileRecoveryImageLoft";
import {
  compileRecoverySupportLoft,
} from "../internal/loft-compilation/compileRecoverySupportLoft";

/**
 * Compiles saved lateral loft recipes into AutoMovie models.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryCompilation {
  /**
   * Compiles saved ellipse coefficients into a bicubic model in metres.
   *
   * Each scale factor is positive and finite, with height anchored at the lowest
   * station. Construction curves sample the same atlas. The atlas retains the
   * realization budget. A valid recipe returns `partial` with unobserved caps
   * and interior. A blank name gets a stand-in and is named by a finding. Other
   * invalid inputs return a refusal without model data.
   */
  export function compileImageLoft(
    recipe: IAutoMovieRecoveryImageLoft,
    budget: IAutoMovieRecoveryImageLoftBudget,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryImageRealization> {
    return compileRecoveryImageLoft(recipe, budget);
  }

  /**
   * Compiles a saved support loft into lateral geometry in metres.
   *
   * Each scale factor is positive and finite, with height anchored at the lowest
   * station. Horizontal plane equations are transformed and renormalized.
   * Emission uses the supplied Engine limits. Valid coverage is `partial` with
   * unseen concavity, caps and interior. A blank name gets a stand-in and is
   * named by a finding. Refusals return no model.
   */
  export function compileSupportLoft(
    recipe: IAutoMovieRecoverySupportLoft,
    budget: IAutoMovieRecoverySupportLoftBudget,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoverySupportRealization> {
    return compileRecoverySupportLoft(recipe, budget);
  }
}
