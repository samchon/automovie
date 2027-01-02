import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraCalibration,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMapPose,
} from "../internal/contracts";

import type { IRecoveryPhotoAnchor } from "../internal/photo-recovery/IRecoveryPhotoAnchor";
import type { IRecoveryPhotoBoard } from "../internal/photo-recovery/IRecoveryPhotoBoard";
import type { IRecoveryPhotoBoardBudget } from "../internal/photo-recovery/IRecoveryPhotoBoardBudget";
import type { IRecoveryPhotoCalibration } from "../internal/photo-recovery/IRecoveryPhotoCalibration";
import type { IRecoveryPhotoCalibrationPolicy } from "../internal/photo-recovery/IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoCorner } from "../internal/photo-recovery/IRecoveryPhotoCorner";
import { locatePhotoCamera } from "../internal/photo-recovery/locatePhotoCamera";
import { preparePhotoCalibration } from "../internal/photo-recovery/preparePhotoCalibration";
import { preparePhotoObservation } from "../internal/photo-recovery/preparePhotoObservation";
import type { AutoMovieRecoveryHumanPhoto } from "./AutoMovieRecoveryHumanPhoto";

/**
 * Independent lens calibration for a fixed capture mode, crop and orientation.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryPhotoCalibration {
  export type IBoard = IRecoveryPhotoBoard;
  export type ICorner = IRecoveryPhotoCorner;
  export type IEvidence = IRecoveryPhotoCalibration;
  export type IPolicy = IRecoveryPhotoCalibrationPolicy;
  export type IBudget = IRecoveryPhotoBoardBudget;
  export type IAnchor = IRecoveryPhotoAnchor;
  /** A length of the scene that was measured independently of this photo. */
  export interface IDistance {
    /** What was measured and how, such as a door frame, a wheelbase or a stature. */
    source: string;
    /** The two sites it joins, in site units. They need not be visible. */
    between: readonly [Readonly<AutoMovieVector3Tuple>, Readonly<AutoMovieVector3Tuple>];
    distanceM: number;
    /** Absolute error bound in metres, or null if unknown. */
    uncertaintyM: number | null;
    /** Opaque local revision of the measurement, changed when edited. */
    revision?: string;
  }

  export interface IScale {
    metresPerUnit: number;
    /** Least and greatest scale that every length with an error bound allows, or null without one. */
    minimum: number | null;
    maximum: number | null;
    /**
     * Length in the scene less the measured one, for each supplied distance.
     * Null when the measurement was unusable or its scaled residual is not
     * representable; the indexed finding names why.
     */
    differencesM: (number | null)[];
  }

  export interface ISeed {
    /** World-to-camera pose with its translation in site units. */
    pose: IAutoMovieRecoveryMapPose;
    /**
     * Other poses that meet the tolerance everywhere, the closer ones first.
     * Few or flat points can have them. A validation site decides.
     */
    alternatives: IAutoMovieRecoveryMapPose[];
    /** Whether the orientation was taken as it is, adjusted within its uncertainty or found from the anchors. */
    rotationSource: "supplied" | "adjusted" | "estimated";
    /** Null means relative site units. This never certifies a physical scale. */
    scale: IScale | null;
    /** Supplied sensor uncertainty. */
    sensorUncertaintyPx: number | null;
    /**
     * Covariance of three turns about the camera axes in radians, then of the
     * translation in site units, from the pixel uncertainties and that of the
     * orientation. The sites count as exact, and so does a supplied
     * orientation. Null where no pixel uncertainty is known.
     */
    covariance: number[][] | null;
    /** Singular ratio of what the start had to find: the shift, or the turns where no orientation is known. */
    designRatio: number;
    /** Largest reprojection error at an anchor. */
    maximumErrorPx: number;
    /**
     * Each anchor's reprojection error, and to first order the one it would have
     * without taking part in the fit. The second is null where the others do not
     * fix the camera. A mistaken anchor stands out there.
     */
    anchors: { errorPx: number; heldOutErrorPx: number | null }[];
    /** Largest error at a validation site, or null without one or with one behind the camera. */
    validationErrorPx: number | null;
  }

  export interface ICapture {
    /** Stable local key for the device, lens setting, orientation and crop. */
    mode: string;
    width: number;
    height: number;
  }

  export interface IInput extends ICapture {
    boards: readonly IBoard[];
    policy: IPolicy;
    budget: IBudget;
    /** Numerical inversion error in pixels, separate from capture uncertainty. */
    tolerancePx: number;
    /** Maximum forward evaluations per corrected pixel. */
    maxIterations: number;
  }

  export interface IChart {
    width: number;
    height: number;
    /** Corrected chart. Board residuals do not quantify physical sensor uncertainty. */
    camera: IAutoMovieRecoveryCameraCalibration;
  }

  export interface IPrepared extends IChart, ICapture {
    evidence: IEvidence;
    /** Distinguish a failed inverse from an out-of-frame corrected site. */
    correct(
      capture: ICapture, pixel: Readonly<AutoMovieVector2Tuple>,
    ): IAutoMovieResult<AutoMovieVector2Tuple, IAutoMovieRecoveryError, null>;
    /**
     * Resample categorical labels from the capture. Unverified pixels become 255,
     * and so do pixels with an unknown label, which is named. Null for another
     * capture or another number of labels.
     */
    mask(
      capture: ICapture,
      labels: Uint8Array,
    ): IAutoMovieResult<Uint8Array, IAutoMovieRecoveryError, Uint8Array | null>;
  }

  /**
   * Fit one lens and check independent validation corners. Each correction
   * consumes an original pixel centre and returns a pinhole pixel centre for
   * AutoMovieRecoveryHumanPhoto.project. This does not determine the size
   * of the subject, its pose or its distance from the camera.
   *
   * Unusable corners and boards are left out and named. A lens that misses the
   * tolerance or that nothing checked comes back with that finding, and null
   * where the boards determine no lens.
   */
  export function prepare(
    input: IInput,
  ): IAutoMovieResult<IPrepared, IAutoMovieRecoveryError, IPrepared | null> {
    return preparePhotoCalibration(input);
  }

  export interface ILocation {
    view: IChart;
    /** World-to-camera rotation in row-major order. Omit it where it is unknown. */
    rotation?: readonly number[] | undefined;
    /**
     * Standard deviation of the rotation about any axis, in radians. The anchors
     * then adjust it. Omit it for a rotation that is certain.
     *
     * @exclusiveMinimum 0
     */
    rotationUncertaintyRadians?: number | undefined;
    /** Two or more points with a rotation, three or more without. */
    anchors: readonly IAnchor[];
    /**
     * Points kept out of the fit that must also meet the tolerance. Anchors on
     * one line cannot tell a turn about it, so one of these has to lie off it.
     */
    validation?: readonly IAnchor[] | undefined;
    /** Measured lengths that set the scale. Omit them for relative site units. */
    distances?: readonly IDistance[] | undefined;
    /** Metres of one site unit where they are known, 1 for sites in metres. Distances are checked against it. */
    siteUnitM?: number | undefined;
    /** Minimum singular ratio for what the anchors determine and for the directions between the sites. */
    minimumRatio: number;
    /** Maximum reprojection discrepancy at any anchor or validation site, in corrected pixels. */
    tolerancePx: number;
    /** The refinement ends by itself; its iterations are limited only where a limit is given. */
    budget: Pick<IBudget, "maxSingularSweeps"> & Partial<Pick<IBudget, "maxRefinementIterations">>;
  }

  /**
   * Place the camera of a photo from known points of the scene.
   *
   * With an orientation two points are enough, without one three points give up
   * to four poses and more points one. Points on one line cannot tell a turn
   * about it, so verify another site off this line. Reserve further sites for
   * evaluating the regenerated subject.
   *
   * Where no pose meets the tolerance, the closest one comes back with the site
   * that it misses most. Null where the anchors fix no pose.
   */
  export function locate(
    input: ILocation,
  ): IAutoMovieResult<ISeed, IAutoMovieRecoveryError, ISeed | null> {
    return locatePhotoCamera(input);
  }

  export interface IObservation {
    capture: ICapture;
    /** Confirmed sites in the original oriented image. Keep calibration anchors out. */
    visible: ReadonlyMap<string, AutoMovieRecoveryHumanPhoto.IVisibleSite>;
    /** Optional confirmed categorical labels on the original grid. */
    mask?: Uint8Array;
    pose: ISeed["pose"];
  }

  /**
   * Correct one fixed set of observations once for all subsequent candidate
   * projections. A site that cannot be corrected is left out and named. Null
   * without any observation.
   */
  export function observe(
    prepared: IPrepared, input: IObservation,
  ): IAutoMovieResult<
    AutoMovieRecoveryHumanPhoto.IProjectionView,
    IAutoMovieRecoveryError,
    AutoMovieRecoveryHumanPhoto.IProjectionView | null
  > {
    return preparePhotoObservation(prepared, input);
  }
}
