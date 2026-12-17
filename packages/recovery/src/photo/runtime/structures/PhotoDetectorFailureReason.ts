/**
 * Why the photo detectors refused or failed.
 *
 * - `model`: a model file is missing, off the page's origin or differs from
 *   its pin.
 * - `backend`: the requested backend could not start.
 * - `budget`: the photo file exceeds the byte budget.
 * - `decode`: the browser could not decode the photo.
 * - `region`: the face region leaves the photo.
 * - `detector`: a detector threw or returned an unexpected shape.
 */
export type PhotoDetectorFailureReason =
  | "model"
  | "backend"
  | "budget"
  | "decode"
  | "region"
  | "detector";
