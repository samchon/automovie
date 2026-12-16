/**
 * The first check a portrait field failed.
 *
 * - `depth`: a frontal chord cannot measure the field.
 * - `view`: the pose is unavailable or beyond the frontal limit.
 * - `lips`: the lips are parted or their landmarks are missing.
 * - `scale`: no usable scale exists.
 * - `landmarks`: a site is missing or not finite.
 * - `domain`: the value lies outside the Human field's range or the learned
 *   model's training range.
 */
export type PhotoFaceOmissionReason = "depth" | "view" | "lips" | "scale" | "landmarks" | "domain";
