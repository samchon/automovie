import { test_engine_geometry_split_band_local_scale as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_band_local_scale.test";

/**
 * `AutoMovieEngineConstructionSplitBand.strip` publishes a regular analytic
 * ribbon whose Gaussian-rounded local scale stays above one cap, by one
 * certified uniform attenuation, and keeps an original backward zero.
 *
 * Fixture: a unit circle of 192 cardinal columns in the plane y = 0 onto a unit
 * cylinder (station 1, length 1); the host's station jet is [0, L, 0], and on
 * the curved case column 0 has second jet [0, -4 e^eta L^2, 0], eta = 1/128:
 * the host G(s, theta) = (cos theta, s - 2 e^eta T(theta) s^2, sin theta) with
 * the cardinal kernel T, regular on |s| <= 1/16. Its quintic Hermite controls
 * [0, f/5, (2 f - e^eta f^2)/5, 1 - 2 f/5, 1 - f/5, 1] stay ordered only for f
 * <= e^-eta at column 0, and for f <= 1 elsewhere.
 *
 * Scenarios:
 *
 * 1. Curved: the prepared columns are the unit chords with those jets, all
 *    forward, factors e^-eta at column 0 and 1 elsewhere, common factor e^-eta.
 *    The 64 local passes each adjust only column 0 (`above-own`, no lower),
 *    with log targets -eta and 0 and a field in (0, 1]; the last pass's log
 *    excess is over 9e-6 (Gaussian self weight 0.079 < w < 0.10 gives delta_63
 *
 * > 0.9^64 / 128 - 1e-9). One accepted certificate, no refusal; the published
 * > factors are alpha times the last field with 0 < alpha < 1, e^-eta at column
 * > 0, rising by more than eta / 2 to the antipode, the certificate's field equal
 * > to them, under the prepared factors, limited at column 0. The published rails
 * > keep the points, u = [0, f, 0] and the scaled second jets, and their
 * > projected controls are ordered.
 *
 * 2. Normal (no curvature): one settled pass of field 1 and smooth 0, no
 *    certificate, and the published strip is the cylinder itself at stations 0,
 *    0.5 and 1 and four quarter clocks.
 * 3. Backward zero: the curved case with a zero first jet at the antipode keeps
 *    that column backward (191 forward), the same common factor and 64
 *    `above-own` passes with excess over 9e-6, one accepted positive
 *    certificate, and publishes the column's zero station jet and backward
 *    status with the certificate's scale at its child end.
 * 4. Mutating a certificate the trace hands out changes no publication.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names certified common attenuation, local trace ordering, the cylindrical control and backward-zero preservation.
 * @evidence contracts/development/testing.md#behavioral-verification Creates the actual ribbon with and without curved station jets and observes published factors, controls, recorded certificate and trace isolation.
 * @evidence contracts/development/testing.md#independent-expectations The written quintic controls stay ordered at the curved column only through exp(−η). The Gaussian self-weight bounds the last pre-certification residual. The straight cylinder supplies the unscaled reference.
 */
export function test_engine_geometry_split_band_local_scale(): void {
  verify();
}
