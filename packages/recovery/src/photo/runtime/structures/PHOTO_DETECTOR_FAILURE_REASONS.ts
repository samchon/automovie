/**
 * Why the photo detectors refuse or fail.
 *
 * - `model`: a model file or engine is missing, off the page's origin or
 *   differs from its pin.
 * - `backend`: the requested backend could not start.
 * - `budget`: the photo file exceeds the byte budget.
 * - `busy`: the session still reads another photo.
 * - `decode`: the browser could not decode the photo.
 * - `region`: a region leaves the photo.
 * - `detector`: a detector threw or returned an unexpected shape.
 */
export const PHOTO_DETECTOR_FAILURE_REASONS = [
  "model",
  "backend",
  "budget",
  "busy",
  "decode",
  "region",
  "detector",
] as const;
