import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryOrderedCuts,
  IAutoMovieRecoveryOrderedLineage,
  IAutoMovieRecoverySavedCurveBinding,
} from "../internal/contracts";

import { AutoMovieRecoveryShape } from "../geometry/AutoMovieRecoveryShape";
import {
  bindRecoverySavedFits,
} from "../internal/section-connectivity/bindRecoverySavedFits";

/**
 * Acquisition owner for ordered source cuts and equality-gated saved-cubic
 * correspondence. Source bytes and stage receipts remain the existing program's
 * responsibility. Both operations return acquisition metadata and never replace
 * generated or saved skin.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryOrderedLineage {
  /**
   * Reobserves saved sections in their original registered millimetre frame.
   *
   * Supply verified artifact identities and one unique native face ordinal per
   * triangle. A refused saved binding returns its findings and any already
   * bound sections. An invalid face map throws.
   */
  export function observeCuts(
    input: IAutoMovieRecoveryOrderedLineage.IInput,
  ): IAutoMovieResult<IAutoMovieRecoveryOrderedCuts, IAutoMovieRecoveryError, IAutoMovieRecoveryOrderedCuts | null> {
    return AutoMovieRecoveryShape.observeOrderedCuts(input);
  }

  /**
   * Recover pointwise correspondence for selected saved cubics. Supply
   * verified cut and target identities and the original fit policy. A target
   * qualifies only if replay reproduces the saved numeric coefficients and
   * widths. Local failures retain their milestones, and source or frame
   * conflicts throw before fitting.
   */
  export function bindSavedFits(
    input: IAutoMovieRecoveryOrderedLineage.IInput,
    cuts: IAutoMovieRecoveryOrderedCuts,
    targets: readonly IAutoMovieRecoveryOrderedLineage.ITarget[],
  ): IAutoMovieResult<
    IAutoMovieRecoverySavedCurveBinding[],
    IAutoMovieRecoveryError,
    IAutoMovieRecoverySavedCurveBinding[] | null
  > {
    return bindRecoverySavedFits(input, cuts, targets);
  }
}
