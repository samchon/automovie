import type {
  AutoMovieVector2Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMapPose } from "../internal/contracts";

/** One photo of a subject and what was marked on it, in lens-corrected pixels. */
export interface IPhotoSubjectView {
  readonly camera: IPhotoSubjectView.ICamera;

  /**
   * Optional shared time or pose knot key. Views sharing the same knot reuse
   * one `model.evaluate` shape per trial instead of re-evaluating per camera.
   */
  readonly knot?: number | string | undefined;

  /** Marked points of the subject by name. */
  readonly landmarks?: readonly IPhotoSubjectView.ILandmark[];

  /** The edge of the subject against the background. */
  readonly outline?: IPhotoSubjectView.IOutline;
}

export namespace IPhotoSubjectView {
  /** A camera with the axes x right, y down and z into the picture. */
  export type ICamera = IPerspective | IParallel;

  /** A calibrated camera, such as one placed by `AutoMovieRecoveryPhotoCalibration.locate`. */
  export interface IPerspective {
    readonly type: "perspective";

    /** Row-major 3 by 3 calibration matrix. */
    readonly intrinsic: readonly number[];

    /** From the subject to the camera. */
    readonly pose: IAutoMovieRecoveryMapPose;

    /** What the fit may change from its given value. */
    readonly free?: readonly ("pose" | "focal")[];
  }

  /** A distant camera of unknown lens. The subject's size and the scale of the photo are one unknown. */
  export interface IParallel {
    readonly type: "parallel";

    /** Row-major rotation from the subject to the camera. */
    readonly rotation: readonly number[];

    /**
     * Pixels per unit of the subject.
     *
     * @exclusiveMinimum 0
     */
    readonly scale: number;

    /** Pixel of the subject's origin. */
    readonly offset: Readonly<AutoMovieVector2Tuple>;

    /** What the fit may change from its given value. */
    readonly free?: readonly ("pose" | "scale")[];
  }

  export interface ILandmark {
    readonly name: string;
    readonly pixel: Readonly<AutoMovieVector2Tuple>;

    /**
     * Standard deviation of each coordinate in pixels.
     *
     * @exclusiveMinimum 0
     */
    readonly deviationPx: number;
  }

  export interface IOutline {
    /** Points along the edge, in any order. Leave out parts that something else hides. */
    readonly points: readonly Readonly<AutoMovieVector2Tuple>[];

    /**
     * Standard deviation across the edge in pixels.
     *
     * @exclusiveMinimum 0
     */
    readonly deviationPx: number;
  }
}
