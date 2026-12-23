/**
 * Why the photo detectors refuse or fail.
 *
 * - `model`: a model file is missing, off the page's origin or differs from
 *   its pin.
 * - `backend`: the requested backend could not start.
 * - `budget`: the photo file exceeds the byte budget.
 * - `decode`: the browser could not decode the photo.
 * - `region`: the face region leaves the photo.
 * - `detector`: a detector threw or returned an unexpected shape.
 */
export const PHOTO_DETECTOR_FAILURE_REASONS = [
  "model",
  "backend",
  "budget",
  "decode",
  "region",
  "detector",
] as const;
