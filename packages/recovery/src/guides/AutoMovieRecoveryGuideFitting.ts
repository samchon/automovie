import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IAutoMovieRecoveryResult } from "../internal/contracts";
import { discoverGuides } from "../internal/guide-fitting/discoverGuides";
import { readGuideSection } from "../internal/guide-fitting/readGuideSection";
import { validateGuideFit } from "../internal/guide-fitting/validateGuideFit";

/** Editable longitudinal hints for a single band of registered sections. */
export namespace AutoMovieRecoveryGuideFitting {
  /** One selected mesh cut or sampled loft loop in a common orthonormal plane chart. */
  export interface ISection {
    /** Signed distance along the chosen section normal in millimetres. */
    stationMm: number;
    /** Open contours cannot determine a full radial profile. */
    closed: boolean;
    /** Ordered millimetre offsets from a common interior axis, without a closing copy. */
    pointsMm: readonly Readonly<AutoMovieVector2Tuple>[];
  }

  /** Training observations and the accepted radial discrepancy on their planes. */
  export interface IRequest {
    /** At least two sections in strictly increasing station order. */
    sections: readonly ISection[];
    /**
     * Maximum paired edge discrepancy at the supplied cuts, in millimetres.
     *
     * @exclusiveMinimum 0
     */
    toleranceMm: number;
    /**
     * Optional limit on longitudinal profiles, including scale.
     *
     * @type int64
     * @minimum 0
     * @maximum 9007199254740991
     */
    maxGuides?: number;
    /**
     * Reserved cuts scored after fitting, in strictly increasing station order
     * inside the training band and distinct from every training station. They
     * never choose rays or profiles.
     */
    heldOut?: readonly ISection[];
  }

  /** One held-out cut's paired reconstruction discrepancy. */
  export interface ICutError {
    /** Reserved station coordinate in millimetres. */
    stationMm: number;
    /** Largest paired polygon discrepancy at this cut, in millimetres. */
    errorMm: number;
  }

  /** Held-out reconstruction measurements of one editable guide model. */
  export interface IValidation {
    /** One measurement per held-out cut, in input order. */
    errorsMm: readonly ICutError[];
    /** Largest held-out error, or null without held-out cuts. */
    errorMm: number | null;
  }

  /** A template corner or an inserted ray with a piecewise linear guide. */
  export interface IRay {
    /** Angle in radians from the first planar axis toward the second, in (-π, π]. */
    angle: number;
    /**
     * Radius on the reference polygon, in millimetres.
     *
     * @exclusiveMinimum 0
     */
    radiusMm: number;
    /** Editable [station, radius] pairs in millimetres, ordered over the full band. */
    profile?: readonly (readonly [number, number])[];
  }

  /** A transverse template and a cyclic interpolation of longitudinal scale factors. */
  export interface IModel {
    /** Closed interval of supported station coordinates in millimetres. */
    intervalMm: readonly [number, number];
    /** Traversal of the reference section. */
    clockwise: boolean;
    /** Strictly increasing angles making one revolution about the supplied axis. */
    rays: readonly IRay[];
  }

  /** Training diagnostics describe only the supplied polygons and their planes. */
  export interface IFit {
    model: IModel;
    /** Source station of the transverse template. */
    templateMm: number;
    /** Largest paired polygon discrepancy on training sections, in millimetres. */
    errorMm: number;
    /** Total number of paired boundary evaluations during angular selection. */
    boundaryChecks: number;
    /** Interior station residuals evaluated during profile reduction. */
    profileChecks: number;
    /** Owned snapshot of every training station, including reduced interior knots. */
    trainingStationsMm: readonly number[];
    /** One independent reconstruction error per reserved cut, in input order. */
    heldOutErrorsMm: readonly ICutError[];
    /** Largest held-out reconstruction error, or null without held-out cuts. */
    heldOutErrorMm: number | null;
  }

  /**
   * Selects rays shared across heights, starting with a single middle section.
   *
   * Use one closed loop per plane, for example from prepareCutExact and to2.
   * Each ray from the chart origin must meet each polygon exactly once.
   * A budget stop retains the best measured approximation. No between-plane accuracy,
   * anatomical landmark or minimum guide count is inferred.
   */
  export function discover(input: IRequest): IAutoMovieRecoveryResult<IFit> {
    return discoverGuides(input);
  }

  /**
   * Rebuilds a polygon at one supported station after optional profile edits.
   *
   * Between guide rays the template scale varies linearly with polar angle.
   * With no profiles the template is constant. One profile scales it uniformly.
   */
  export function section(model: IModel, stationMm: number): IAutoMovieRecoveryResult<ISection> {
    return readGuideSection(model, stationMm);
  }

  /**
   * Scores reserved cuts against an editable guide model without refitting.
   *
   * The fit supplies the complete training station snapshot, so a held-out cut
   * cannot reuse an interior station discarded by profile reduction. A cut
   * beyond tolerance is reported beside the retained measurements. Without
   * held-out cuts the validation error is null, never zero.
   */
  export function validate(
    fit: IFit,
    heldOut: readonly ISection[],
    toleranceMm: number,
  ): IAutoMovieRecoveryResult<IValidation> {
    return validateGuideFit(fit, heldOut, toleranceMm);
  }
}
