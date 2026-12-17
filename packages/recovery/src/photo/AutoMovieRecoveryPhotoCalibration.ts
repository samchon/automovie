import type {
  AutoMovieVector2Tuple,
  IAutoMovieRecoveryCameraCalibration,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IRecoveryPhotoAnchor } from "../internal/photo-recovery/IRecoveryPhotoAnchor";
import type { IRecoveryPhotoBoard } from "../internal/photo-recovery/IRecoveryPhotoBoard";
import type { IRecoveryPhotoBoardBudget } from "../internal/photo-recovery/IRecoveryPhotoBoardBudget";
import type { IRecoveryPhotoCalibration } from "../internal/photo-recovery/IRecoveryPhotoCalibration";
import type { IRecoveryPhotoCalibrationPolicy } from "../internal/photo-recovery/IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoCorner } from "../internal/photo-recovery/IRecoveryPhotoCorner";
import type { IRecoveryPhotoSeed } from "../internal/photo-recovery/IRecoveryPhotoSeed";
import { locatePhotoCamera } from "../internal/photo-recovery/locatePhotoCamera";
import { preparePhotoCalibration } from "../internal/photo-recovery/preparePhotoCalibration";
import { preparePhotoObservation } from "../internal/photo-recovery/preparePhotoObservation";
import type { AutoMovieRecoveryHumanPhoto } from "./AutoMovieRecoveryHumanPhoto";

/** Independent lens calibration for a fixed capture mode, crop and orientation. */
export namespace AutoMovieRecoveryPhotoCalibration {
  export type IBoard = IRecoveryPhotoBoard;
  export type ICorner = IRecoveryPhotoCorner;
  export type IEvidence = IRecoveryPhotoCalibration;
  export type IPolicy = IRecoveryPhotoCalibrationPolicy;
  export type IBudget = IRecoveryPhotoBoardBudget;
  export type IAnchor = IRecoveryPhotoAnchor;
  export interface IDistance {
    /** A physical distance in metres supplied independently of this photo. */
    type: "standing-stature" | "registered-distance";
    distanceM: number;
    /** Absolute error bound in metres, or null if unknown. */
    uncertaintyM: number | null;
    /** Opaque local revision of the measurements, changed when edited. */
    revision: string;
  }

  export interface ISeed {
    /** Conditional on the supplied orientation. Only translation is fitted. */
    pose: IRecoveryPhotoSeed["pose"];
    rotationSource: "supplied";
    /** Null means relative site units. This never certifies a physical scale. */
    suppliedDistance: IDistance | null;
    /** Supplied sensor uncertainty. The site and pose covariance is unknown. */
    sensorUncertaintyPx: number | null;
    designRatio: number;
    maximumErrorPx: number;
    /** Residual on a third site excluded from the translation solve. */
    validationErrorPx: number;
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
    /** Resample categorical labels from the capture. Unverified pixels become 255. */
    mask(
      capture: ICapture,
      labels: Uint8Array,
    ): IAutoMovieResult<Uint8Array, IAutoMovieRecoveryError, null>;
  }

  /**
   * Fit one lens and check independent validation corners. Each correction
   * consumes an original pixel centre and returns a pinhole pixel centre for
   * AutoMovieRecoveryHumanPhoto.project. This does not determine the size
   * of the subject, its pose or its distance from the camera.
   */
  export function prepare(
    input: IInput,
  ): IAutoMovieResult<IPrepared, IAutoMovieRecoveryError, null> {
    return preparePhotoCalibration(input);
  }

  export interface ILocation {
    view: IChart;
    /** Independently known world-to-camera rotation in row-major order. */
    rotation: readonly number[];
    anchors: readonly [IAnchor, IAnchor];
    /** An independently observed off-axis correspondence in the same pose. */
    validation: IAnchor;
    /** Supply null for relative site units. Metric sites must be in metres. */
    suppliedDistance: IDistance | null;
    /** Minimum singular ratio for normalized anchor rays and for the two independent site directions. */
    minimumRatio: number;
    /** Maximum reprojection discrepancy at any of the three sites, in corrected pixels. */
    tolerancePx: number;
    budget: Pick<IBudget, "maxLinearEntries" | "maxSingularSweeps">;
  }

  /**
   * Estimate translation conditional on an externally supplied orientation.
   * Two anchors cannot distinguish rotations about their common axis. Verify
   * another site off this line before returning the conditional translation.
   * Reserve further sites for evaluating the regenerated subject.
   */
  export function locate(
    input: ILocation,
  ): IAutoMovieResult<ISeed, IAutoMovieRecoveryError, null> {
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

  /** Correct one fixed set of observations once for all subsequent candidate projections. */
  export function observe(
    prepared: IPrepared, input: IObservation,
  ): IAutoMovieResult<AutoMovieRecoveryHumanPhoto.IProjectionView, IAutoMovieRecoveryError, null> {
    return preparePhotoObservation(prepared, input);
  }
}
