import { test_engine_geometry_local_scale_boundary as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_local_scale_boundary.test";

/**
 * `AutoMovieEngineConstructionLocalScaleMinorant.create` attenuates a positive
 * scale field by one factor alpha that every literal certificate admits, or
 * refuses at the stage that fails; it never tries a second candidate.
 *
 * Expectations are exact binary64 values: the predecessor of 1/2 is 1/2 -
 * 2^-54, and its products by 1/2 and 1/4 are exact dyadics; MIN_VALUE times a
 * factor below 2^-1022 rounds to zero.
 *
 * Scenarios:
 *
 * 1. A field already under its caps (caps listed out of field order) and a field
 *    exactly on its cap keep every value with alpha 1, no limiting column, and
 *    two certificate calls per cap.
 * 2. Field (1, 1/2, 1/4) with caps 1/2 at 0 and 1 at 1 takes alpha = 1/2 - 2^-54
 *    and limiting column 0; the four cap calls are forward and the fifth, the
 *    uncapped column 2, backward. A tie of two limiting columns lists both.
 * 3. A held certificate refusing the admitted factor stops at `held-certificate`
 *    after one call; a final certificate refusing the candidate stops at
 *    `candidate-certificate` after two, or at the backward column after three;
 *    a stricter log obstacle stops at `candidate-log`; each refusal keeps the
 *    certificate's own reason.
 * 4. A MIN_VALUE cap on 1 has a zero alpha (`alpha`); a positive alpha that takes
 *    MIN_VALUE to zero refuses at `candidate-field`; a MIN_VALUE field on a
 *    MIN_VALUE cap is admitted unchanged.
 * 5. Empty fields and caps, field values 0, -1 and 2, factors 0, -1 and 2, a
 *    positive logarithm, indices -1 and past the field and a duplicate index
 *    refuse at `input-field` or `input-cap` with no certificate call.
 * 6. No call changes its field or caps.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the held versus candidate checks, exact attenuated factor, call order and field or underflow refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Submits explicit scale and cap arrays with counted certificates and checks accepted factors, limiting columns, returned failures and input preservation.
 * @evidence contracts/development/testing.md#independent-expectations The predecessor of one half is one half minus 2 to the power −54. Its dyadic products and the MIN_VALUE underflow independently fix the accepted and refused stages.
 */
export function test_engine_geometry_local_scale_boundary(): void {
  verify();
}
