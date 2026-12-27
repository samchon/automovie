import type {
  IAutoMovieRecoveryMapJointFit,
} from "../fitting/IAutoMovieRecoveryMapJointFit";
import type {
  IAutoMovieRecoveryMapPose,
} from "../map/IAutoMovieRecoveryMapPose";
import type {
  IAutoMovieRecoverySceneLandmark,
} from "../observation/IAutoMovieRecoverySceneLandmark";
import type {
  IAutoMovieRecoverySceneTrackRefusal,
} from "./IAutoMovieRecoverySceneTrackRefusal";

/**
 * Detached outcome of completing one scene checkpoint. The caller can commit
 * the geometry only when `accepted` is true.
 */
export interface IAutoMovieRecoverySceneCheckpoint {
  /**
   * True when convergence, gauge, final retained-point qualification and
   * population closure all pass.
   */
  accepted: boolean;

  /** Available qualification failures from the last evaluated proposal. */
  reasons: string[];

  /**
   * Accepted poses in original source order with nulls for unregistered views,
   * or an empty array on refusal.
   */
  poses: (IAutoMovieRecoveryMapPose | null)[];

  /**
   * Accepted points with their retained measurements and actual supporting
   * pairs, or an empty array on refusal.
   */
  landmarks: IAutoMovieRecoverySceneLandmark[];

  /** Observed tracks without a qualified point on acceptance, empty on refusal. */
  refusedTracks: IAutoMovieRecoverySceneTrackRefusal[];

  /** Last completed joint fit report, or null before a report exists. */
  joint: IAutoMovieRecoveryMapJointFit | null;

  /** Number of points in the last evaluated fitting population. */
  proposedLandmarks: number;

  /** Number of image measurements in the last evaluated fitting population. */
  proposedObservations: number;

  /**
   * Largest Euclidean pixel residual of the last fitted proposal, accepted or
   * not. Null before a fit, or when a point ended behind a camera.
   */
  maximumReprojectionErrorPx: number | null;

  /**
   * Minimum across the points of the last fitted proposal of their strongest
   * acute ray angle in radians, accepted or not. Null before a fit.
   */
  minimumPointParallaxRadians: number | null;
}
