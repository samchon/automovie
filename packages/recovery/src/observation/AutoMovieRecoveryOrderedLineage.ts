import type {
  IAutoMovieRecoveryOrderedCuts,
  IAutoMovieRecoveryOrderedLineage,
  IAutoMovieRecoverySavedCurveBinding,
} from "@automovie/interface";

import { AutoMovieRecoveryShape } from "../geometry/AutoMovieRecoveryShape";
import {
  bindRecoverySavedFits,
} from "../internal/section-connectivity/bindRecoverySavedFits";

/**
 * Acquisition owner for ordered source cuts and equality-gated saved-cubic
 * correspondence. Source bytes and stage receipts remain the existing program's
 * responsibility. Both operations return acquisition metadata and never replace
 * generated or saved skin.
 */
export namespace AutoMovieRecoveryOrderedLineage {
  /**
   * Reobserves saved sections in their original registered millimetre frame.
   *
   * Supply verified artifact identities and one unique native face ordinal per
   * triangle. Keep arrays unchanged. Invalid maps or mismatched frames or
   * contour populations throw.
   */
  export function observeCuts(
    input: IAutoMovieRecoveryOrderedLineage.IInput,
  ): IAutoMovieRecoveryOrderedCuts {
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
  ): IAutoMovieRecoverySavedCurveBinding[] {
    return bindRecoverySavedFits(input, cuts, targets);
  }
}
