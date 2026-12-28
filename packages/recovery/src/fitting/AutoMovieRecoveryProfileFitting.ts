import type {
  IAutoMovieRecoveryImageProfilesFitting,
  IAutoMovieRecoveryScalarIntervalsSelection,
  IAutoMovieRecoveryScalarProfilesFitting,
  IAutoMovieRecoveryScalarWindow,
} from "../internal/contracts";

import {
  fitRecoveryImageProfiles,
} from "../internal/profile-fitting/fitRecoveryImageProfiles";
import {
  fitRecoveryScalarProfiles,
} from "../internal/profile-fitting/fitRecoveryScalarProfiles";
import {
  selectRecoveryScalarIntervals,
} from "../internal/profile-fitting/selectRecoveryScalarIntervals";

/**
 * Fits physical scalar fields and selects saved physical intervals.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryProfileFitting {
  /**
   * Fits aligned ellipse centres and radii in one cubic spline chart.
   *
   * Each millimetre sample lists two radii followed by two centres. The first
   * and last stations set the chart. The minimum QR diagonal ratio is in (0,
   * 1). Returns metre controls. Invalid samples, insufficient rank or
   * nonpositive radii throw.
   */
  export function fitImageProfiles(
    samples: IAutoMovieRecoveryImageProfilesFitting.ISamples,
    spans: number,
    minimumRankRatio: number,
  ): IAutoMovieRecoveryImageProfilesFitting.IResult {
    return fitRecoveryImageProfiles(samples, spans, minimumRankRatio);
  }

  /**
   * Fits scalar profiles in a clamped uniform cubic spline.
   *
   * Use equal-width millimetre rows in increasing station order, with at least
   * three more rows than spans. The minimum QR diagonal ratio is in (0, 1).
   * Returns metre intervals and controls. Invalid samples or an undecided fit
   * throw.
   */
  export function fitScalarProfiles(
    samples: IAutoMovieRecoveryScalarProfilesFitting.ISamples,
    spans: number,
    minimumRankRatio: number,
  ): IAutoMovieRecoveryScalarProfilesFitting.IResult {
    return fitRecoveryScalarProfiles(samples, spans, minimumRankRatio);
  }

  /**
   * Selects whole slabs with positive overlap in a physical window.
   *
   * Supply increasing millimetre levels and a full permutation of slab indices.
   * With no window, retains all slabs in that order. Whole slabs may extend
   * past the window. Levels out of order are sorted, slabs missing in the order
   * follow in source order, and exchanged bounds are put in order, each with a
   * finding. Fewer than two different levels throw.
   */
  export function selectScalarIntervals(
    levelsMm: readonly number[],
    order: readonly number[],
    windowMm?: Readonly<IAutoMovieRecoveryScalarWindow> | undefined,
  ): IAutoMovieRecoveryScalarIntervalsSelection.IResult {
    return selectRecoveryScalarIntervals(levelsMm, order, windowMm);
  }
}
