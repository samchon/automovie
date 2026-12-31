import {
  AutoMovieGeometryRigidTransform,
  type AutoMovieGeometryMeshExtract,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSex,
  AutoMovieRecoveryHumanPhotoField,
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieAdmissionError,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraCalibration,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoInput,
  IAutoMovieRecoveryMapPose,
} from "../internal/contracts";

import type { ILandmarkWeightNormalizationInput } from "../internal/human-photo/ILandmarkWeightNormalizationInput";
import type { ILandmarkWeightNormalizationResult } from "../internal/human-photo/ILandmarkWeightNormalizationResult";
import type { IRecoveryPhotoSharing } from "../internal/human-photo/IRecoveryPhotoSharing";
import type { IRecoveryPhotoSharingSpec } from "../internal/human-photo/IRecoveryPhotoSharingSpec";
import type { IRecoveryShapeMetric } from "../internal/human-photo/IRecoveryShapeMetric";
import { assemblePhotoParameters } from "../internal/human-photo/assemblePhotoParameters";
import { measureRecoveryHumanPhoto } from "../internal/human-photo/measureRecoveryHumanPhoto";
import { normalizeRecoveryLandmarkWeights } from "../internal/human-photo/normalizeRecoveryLandmarkWeights";
import { prepareRecoveryShapeMetric } from "../internal/human-photo/prepareRecoveryShapeMetric";
import { projectHumanPhoto } from "../internal/human-photo/projectHumanPhoto";
import { resolvePhotoParameters } from "../internal/human-photo/resolvePhotoParameters";
import { validateRecoveryPhotoSharing } from "../internal/human-photo/validateRecoveryPhotoSharing";
import { comparePhotoMarks } from "../internal/photo-measure/comparePhotoMarks";
import { readPhotoKnown } from "../internal/photo-measure/readPhotoKnown";
import { recordPhotoFit } from "../internal/photo-part/recordPhotoFit";
import { HUMAN_PHOTO_SUBJECT } from "./HUMAN_PHOTO_SUBJECT";
import type { IPhotoComparison } from "./IPhotoComparison";
import type { IPhotoFitEvidence } from "./IPhotoFitEvidence";
import type { IPhotoMarks } from "./IPhotoMarks";
import type { IPhotoFaceFit } from "./fit";

/**
 * Editable human body measures read from photos.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryHumanPhoto {
  /** Local portrait provenance by head-relative field, bound to one admitted author document. */
  export type IPortraitEvidence = IPhotoFitEvidence;

  /**
   * Record one portrait fit or reopen its separate local document against
   * the admitted author identity. To carry evidence across an edit, pass
   * the previous admission too. Only unchanged fields survive. Replacing
   * an assumed reference width drops every value derived from it.
   * Returns null for a stale or malformed document. The checksum detects
   * mismatches and does not authenticate the author.
   */
  export function portraitEvidence(
    author: IAdmission,
    input: IPhotoFaceFit | string,
    previous?: IAdmission,
  ): Promise<IPortraitEvidence | null> {
    function head(
      { parameters, identity }: IAdmission,
    ): IPhotoFitEvidence.ISubject {
      return { parameters: parameters.head, identity };
    }
    return recordPhotoFit(
      head(author),
      typeof input === "string" ? input : { fit: input, parameters: input.head },
      previous && head(previous),
    );
  }

  /**
   * Cut an upright Human mesh at each confirmed photo row. Use the same pose
   * and unobstructed silhouette in all views. The lowest referenced vertex
   * sets the floor. The body looks along X and Y points up. An oblique photo of
   * a level camera compares the section's extent across that photo.
   *
   * Supply prepared upright sections or indexed triangles in metres.
   * Give the original stature in millimetres
   * when known. A reference takes precedence. Without either, use the mesh's
   * own height for a relative comparison. Rows without a floor, scale or
   * crossing are omitted. Endpoint shifts hold the selected section fixed.
   * Supply Human material charts to separate torso calipers from the arms.
   * Without charts, a torso row requires one unambiguous closed outline.
   *
   * A mark that cannot be used is left out and named. Null for a broken mesh.
   */
  export function compareSurface(
    views: readonly IPhotoMarks[],
    mesh: AutoMovieGeometryMeshExtract.IUpright | Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "indices"> &
      Partial<Pick<IAutoMovieConstructionRealization.IMesh, "coordinates" | "owners">>,
    observedStature?: number,
  ): IAutoMovieResult<IPhotoComparison[], IAutoMovieRecoveryError.IAdmission, IPhotoComparison[] | null> {
    return comparePhotoMarks(
      HUMAN_PHOTO_SUBJECT,
      views,
      { mesh },
      readPhotoKnown(HUMAN_PHOTO_SUBJECT, observedStature),
      (): string => "$input.observedStature",
    );
  }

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
    /** A confirmed site that is not here or lies behind the camera is named and not scored. */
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
   * Turn the scores of a landmark detector into weights of a fit: the inverse
   * variance of each landmark in this picture. The caller states the detector's
   * error relative to the subject's size and how far its scores measure errors.
   * Keep the unweighted reprojection errors of `project` apart from these.
   */
  export function normalizeLandmarkWeights(
    input: ILandmarkWeightNormalizationInput,
  ): IAutoMovieResult<
    ILandmarkWeightNormalizationResult,
    IAutoMovieRecoveryError.IUndecided,
    ILandmarkWeightNormalizationResult
  > {
    return normalizeRecoveryLandmarkWeights(input);
  }

  /**
   * Admit how the unknowns of a fit over several subjects, frames and views are
   * shared, and number their blocks. Twins may share a shape, a child may grow
   * and one lens may serve all views.
   */
  export function validateSharing(
    spec: IRecoveryPhotoSharingSpec,
  ): IAutoMovieResult<
    IRecoveryPhotoSharing,
    IAutoMovieRecoveryError.IAdmission,
    null
  > {
    return validateRecoveryPhotoSharing(spec);
  }

  /**
   * Prepare an `O(D^2)` float64 thin-QR Gram factor (`R^T R = B^T B`) for
   * exact vertex-equivalent parameter-space L2 distance and regularization.
   */
  export function prepareShapeMetric(
    basis: Float64Array,
    rows: number,
    cols: number,
  ): IRecoveryShapeMetric {
    return prepareRecoveryShapeMetric(basis, rows, cols);
  }

  /**
   * Move a posed subject by an outer transform, such as one found from a photo,
   * when its root turns about `bindPivot` and not about the origin. The pivot
   * can be a pelvis, a horse's root or the foot of a crane.
   *
   * @see AutoMovieGeometryRigidTransform.composeRootPivot
   */
  export function composeRootPose(
    root: IAutoMovieRigidTransform,
    external: IAutoMovieRigidTransform,
    bindPivot: IAutoMovieVector3,
  ): IAutoMovieRigidTransform {
    return AutoMovieGeometryRigidTransform.composeRootPivot(
      root,
      external,
      bindPivot,
    );
  }

  /**
   * Reproject one generated candidate without refitting its camera or
   * excluding inconvenient observations. Keep evaluation views out of
   * fitting. Compare the baseline and edited subject in the same view.
   *
   * A site or silhouette that cannot be scored is named, and the rest is scored.
   * Null without a usable camera.
   */
  export function project(
    view: IProjectionView,
    candidate: IProjectionCandidate,
  ): IAutoMovieResult<IProjection, IAutoMovieRecoveryError, IProjection | null> {
    return projectHumanPhoto(view, candidate);
  }

  /**
   * Reads landmark heights, the inseam, and silhouette breadths and depths
   * from marked photos, each photo at its own scale.
   *
   * A photo's scale is its reference's, else the stature over its own
   * vertex-to-floor span. The stature is the supplied one, else the mean that
   * referenced photos measure. Without either, measures come back only as
   * ratios to stature. Each photo reads as a parallel projection, so the person
   * should stand far from the camera. Photos taken at an angle are solved
   * together. A dimension they do not separate stays unresolved.
   *
   * Put `anatomy` in `IAutoMovieHumanBodyParameters.anatomy`; the Human
   * resolver derives every field `defaulted` names, girths included, since a
   * silhouette's width does not determine them.
   *
   * @param input Marked photos and the stature when known.
   * @returns The measurement, with a finding for everything that was left out of
   * it. First comes a stature that is not positive, then for each photo in
   * order a reference length or pixel count that is not positive, a landmark
   * marked twice, a level on or below its floor, a crotch on or below its outer
   * ankle point, a width marked twice, a width's right edge on or left of its
   * left edge, and a scale or pixel length the arithmetic cannot represent.
   * Last come stature readings, stature scales, readings and ratios that
   * overflow to infinity or underflow to zero.
   */
  export function measure(
    input: IAutoMovieRecoveryHumanPhotoInput,
  ): IAutoMovieResult<
    IAutoMovieRecoveryHumanPhotoMeasurement,
    IAutoMovieRecoveryError.IAdmission
  > {
    return measureRecoveryHumanPhoto(input.views, input.stature);
  }

  /** A neutral head and optional distal baseline supply dimensions a photo cannot determine. */
  export interface IBaseline {
    head: IAutoMovieHumanHeadIdentity;
    /** Optional author choice of the body survey group. */
    sex?: AutoMovieHumanSex;
    /** Optional distal hand and foot dimensions that body photos do not determine. */
    extremities?: IAutoMovieHumanParameters["extremities"];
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
    /** Versioned author document without inferred measurements. */
    identity: string;
  }

  /** Resolved defaults stay separate from the editable parameters. */
  export interface IPreview<Estimate> {
    /** Original author fields before any survey predictions. */
    author: IAdmission;
    /** Neutral parameters including any accepted survey predictions and assumed measures. */
    parameters: Readonly<IAutoMovieHumanParameters>;
    measures: IAutoMovieHumanBodyMeasures;
    estimate?: Estimate;
    /** Present where no photo and no known height gave the scale. */
    assumed?: IAssumedHeight;
  }

  /** The height that Human expects of such a person, which stands in for the missing scale. */
  export interface IAssumedHeight {
    /**
     * The height in millimetres. It is an estimate. Supply the known height
     * instead where there is one.
     *
     * @exclusiveMinimum 0
     */
    stature: number;

    /** Measures that the photos show as fractions of the height, taken at this one. */
    fields: AutoMovieRecoveryHumanPhotoField[];
  }

  /** Supply the exports of @automovie/human to admit, decode or estimate. */
  export interface IHuman<Estimate> {
    AutoMovieHumanParameters: {
      admit(
        input: IAutoMovieHumanParameters,
      ): IAutoMovieResult<
        IAdmission,
        IAutoMovieAdmissionError<"human">,
        IAdmission | null
      >;
      decode(
        text: string,
        format?: "auto",
      ): IAutoMovieResult<
        IAdmission,
        IAutoMovieAdmissionError<"human">,
        IAdmission | null
      >;
      /** Preserve author identity when resolving the full neutral record. */
      resolve(
        parameters: IAutoMovieHumanParameters,
        prior: IAutoMovieHumanSurveyPrior,
      ): IAutoMovieResult<
        IPreview<Estimate>,
        IAutoMovieAdmissionError<"human">,
        IPreview<Estimate> | null
      >;
    };
    AutoMovieHumanBodyAnatomy: {
      resolve(input: IAutoMovieHumanParameters): IAutoMovieHumanBodyMeasures;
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
   * Photos without a scale tell the proportions alone. The body then stands at
   * the height that Human expects of such a person, `assumed` names it, and
   * `author` keeps only what the photos told.
   * Human reports findings in admission order, and what it still admits comes
   * with them. Errors found without a height stay. A warning found at the assumed
   * height replaces the one found at the same site without it. The value is null
   * only where Human admits nothing.
   */
  export function resolve<Estimate>(
    input: IResolution | string,
    human: IHuman<Estimate>,
  ): IAutoMovieResult<
    IPreview<Estimate>,
    IAutoMovieAdmissionError<"human">,
    IPreview<Estimate> | null
  > {
    return resolvePhotoParameters(input, human);
  }
}
