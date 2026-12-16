/**
 * A detector graph the worker loads.
 *
 * - `poseDetector`: BlazePose person detector.
 * - `poseLandmark`: BlazePose Full landmarks with segmentation.
 * - `faceDetector`: short-range face detector.
 * - `faceLandmark`: Face Mesh without attention refinement.
 */
export type PhotoModelGraphName =
  | "poseDetector"
  | "poseLandmark"
  | "faceDetector"
  | "faceLandmark";
