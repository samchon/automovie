import type { PHOTO_DETECTOR_FAILURE_REASONS } from "./PHOTO_DETECTOR_FAILURE_REASONS";

/** One of {@link PHOTO_DETECTOR_FAILURE_REASONS}. */
export type PhotoDetectorFailureReason =
  (typeof PHOTO_DETECTOR_FAILURE_REASONS)[number];
