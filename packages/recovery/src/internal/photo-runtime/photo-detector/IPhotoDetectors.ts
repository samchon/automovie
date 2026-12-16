import type { FaceLandmarksDetector } from "@tensorflow-models/face-landmarks-detection";
import type { PoseDetector } from "@tensorflow-models/pose-detection";

import type { PhotoDetectorBackend } from "../../../photo/runtime/structures/PhotoDetectorBackend";

/** The detectors loaded for one subject. */
export interface IPhotoDetectors {
  /** BlazePose Full with segmentation and no temporal smoothing. */
  pose: PoseDetector;

  /** Face Mesh with its short-range face detector. */
  face: FaceLandmarksDetector;

  /** The backend running both. */
  backend: PhotoDetectorBackend;
}
