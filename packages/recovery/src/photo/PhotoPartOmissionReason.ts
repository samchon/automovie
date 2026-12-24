/**
 * The first check a measure failed. A condition that does not hold is named
 * itself, after `depth` and `view`.
 *
 * - `depth`: the length leans out of the part's front, so no front view shows it.
 * - `view`: the turn is unknown or tilts the length out of the picture.
 * - `scale`: no usable scale exists.
 * - `landmarks`: a point is missing or not finite.
 * - `domain`: the value lies outside the field's limits, or the correction
 *   abstains.
 */
export type PhotoPartOmissionReason = "depth" | "view" | "scale" | "landmarks" | "domain";
