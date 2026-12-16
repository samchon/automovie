import type {
  AutoMovieHumanSex,
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanError,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanMeasurements,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieRecoveryCameraCalibration,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoInput,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieRecoveryMapPose,
  IAutoMovieResult,
} from "@automovie/interface";

import { assemblePhotoParameters } from "../internal/human-photo/assemblePhotoParameters";
import { projectHumanPhoto } from "../internal/human-photo/projectHumanPhoto";
import { resolvePhotoParameters } from "../internal/human-photo/resolvePhotoParameters";
import { measureRecoveryHumanPhoto } from "../internal/human-photo/measureRecoveryHumanPhoto";

/** Editable human body measures read from front and side photos. */
export namespace AutoMovieRecoveryHumanPhoto {
  /** A confirmed visible anatomical correspondence in corrected pixel centres. */
  export interface IVisibleSite {
    pixel: Readonly<AutoMovieVector2Tuple>;
    /** Detector score in [0,1], or null when absent. Never an error bound. */
    confidence: number | null;
  }

  /** Supply one immutable observation support for all candidates in a comparison. */
  export interface IProjectionView {
    width: number;
    height: number;
    camera: IAutoMovieRecoveryCameraCalibration;
    /** R X + t, in the same length unit as the posed sites. */
    pose: IAutoMovieRecoveryMapPose;
    /** Include only correspondences confirmed visible in the observation. */
    visible: ReadonlyMap<string, IVisibleSite>;
    /** Row-major background 0, foreground 1 and excluded pixels 255. */
    mask?: Uint8Array;
  }

  /** Regenerated geometry in this observation's posture. */
  export interface IProjectionCandidate {
    /** Every confirmed site must remain visible and in front of the camera. */
    visible: ReadonlyMap<string, Readonly<AutoMovieVector3Tuple>>;
    /** Binary silhouette rendered with the same pose, chart and crop. */
    mask?: Uint8Array;
  }

  export interface IProjectedSite {
    pixel: AutoMovieVector2Tuple;
    errorPx: number;
    confidence: number | null;
  }

  /** Unweighted image errors on fixed support, never a metric calibration. */
  export interface IProjection {
    sites: ReadonlyMap<string, IProjectedSite>;
    /** Null when no visible points were supplied. */
    rmsPx: number | null;
    validPixels: number;
    intersection: number;
    union: number;
    /** Null without a foreground union on valid pixels. */
    iou: number | null;
  }

  /**
   * Reproject one generated candidate without refitting its camera or
   * excluding inconvenient observations. Keep evaluation views out of
   * fitting. Compare the baseline and edited subject in the same view.
   */
  export function project(
    view: IProjectionView,
    candidate: IProjectionCandidate,
  ): IAutoMovieResult<IProjection, IAutoMovieRecoveryError, null> {
    return projectHumanPhoto(view, candidate);
  }

  /**
   * Reads landmark heights, the inseam, and silhouette breadths and depths
   * from marked photos, each photo at its own scale.
   *
   * A photo's scale is its reference's, else the stature over its own
   * vertex-to-floor span. The stature is the supplied one, else the mean that
   * referenced photos measure. Without either, measures come back only as
   * ratios to stature. Each photo reads as an orthographic projection, so the
   * person should stand far from a level camera.
   *
   * Put `anatomy` in `IAutoMovieHumanBodyParameters.anatomy`; the Human
   * resolver derives every field `defaulted` names, girths included, since a
   * silhouette's width does not determine them.
   *
   * @param input Marked photos and the stature when known.
   * @returns The measurement, or `null` with admission errors. First come a
   * stature that is not finite and positive, then each photo's refusals in
   * photo order: a reference length or pixel count that is not finite and
   * positive, a coordinate that is not finite, a level on or below its floor,
   * a landmark on or above its vertex, a crotch on or below its outer ankle
   * point, a width's right edge on or left of its left edge, or a measure
   * marked twice; then a reference scale or pixel length the arithmetic
   * cannot represent. Only when none occur are stature readings, stature
   * scales, readings and ratios checked, in that order, for overflow to
   * infinity or underflow to zero.
   */
  export function measure(
    input: IAutoMovieRecoveryHumanPhotoInput,
  ): IAutoMovieResult<
    IAutoMovieRecoveryHumanPhotoMeasurement,
    IAutoMovieRecoveryError.IAdmission,
    null
  > {
    return measureRecoveryHumanPhoto(input);
  }

  /** A neutral head supplies dimensions a photo cannot determine. */
  export interface IBaseline {
    head: IAutoMovieHumanHeadIdentity;
    /** Optional author choice of the body survey group. */
    sex?: AutoMovieHumanSex;
  }

  /** Only confirmed appearance settings enter the author record. */
  export interface IProposal {
    baseline: IBaseline;
    measurement?: IAutoMovieRecoveryHumanPhotoMeasurement;
    appearance?: IAutoMovieHumanAppearance;
  }

  /** An optional survey prior applies only when resolving through Human. */
  export interface IResolution extends IProposal {
    prior?: IAutoMovieHumanSurveyPrior;
  }

  /** Human admission keeps missing values absent in the editable record. */
  export interface IAdmission {
    parameters: Readonly<IAutoMovieHumanParameters>;
    /** Versioned author document when the host supports neutral identity. */
    identity?: string;
  }

  /** Resolved defaults stay separate from the editable parameters. */
  export interface IPreview<Estimate> extends IAdmission {
    /** Original author fields before any survey predictions. */
    author?: IAdmission;
    measures: IAutoMovieHumanBodyMeasures;
    estimate?: Estimate;
  }

  /** Supply the exports of @automovie/human to admit, decode or estimate. */
  export interface IHuman<Estimate> {
    AutoMovieHumanParameters: {
      admit(input: IAutoMovieHumanParameters): IAutoMovieResult<IAdmission, IAutoMovieHumanError, null>;
      decode(text: string, format?: "auto"): IAutoMovieResult<IAdmission, IAutoMovieHumanError, null>;
      /** Preserve author identity when resolving the full neutral record. */
      resolve?(
        parameters: IAutoMovieHumanParameters,
        prior: IAutoMovieHumanSurveyPrior,
      ): IAutoMovieResult<IPreview<Estimate>, IAutoMovieHumanError, null>;
    };
    AutoMovieHumanBodyAnatomy: {
      resolve(input: IAutoMovieHumanParameters): IAutoMovieHumanBodyMeasures;
    };
    AutoMovieHumanMeasurements: {
      convert(
        input: IAutoMovieHumanMeasurements,
        prior: IAutoMovieHumanSurveyPrior,
        head: IAutoMovieHumanHeadIdentity,
      ): IAutoMovieResult<IPreview<Estimate>, IAutoMovieHumanError, null>;
    };
  }

  /**
   * Assemble editable parameters without loading Human. Relative readings and
   * unobserved fields stay absent. Use resolve for Human domain checks.
   */
  export function parameters(input: IProposal): IAutoMovieHumanParameters {
    return assemblePhotoParameters(input);
  }

  /**
   * Admit a proposal or decode a plain or versioned neutral document.
   * Save author.identity separately from the optional survey estimate.
   * Human reports findings in admission order.
   */
  export function resolve<Estimate>(
    input: IResolution | string,
    human: IHuman<Estimate>,
  ): IAutoMovieResult<IPreview<Estimate>, IAutoMovieHumanError, null> {
    return resolvePhotoParameters(input, human);
  }
}
