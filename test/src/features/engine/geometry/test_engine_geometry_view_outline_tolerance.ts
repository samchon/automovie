import { test_engine_geometry_view_outline_tolerance as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_view_outline_tolerance.test";

/**
 * Outline creation and `AutoMovieEngineViewOutlineRead.at` admit a
 * floating-point excess within the shared relative construction tolerance,
 * 5e-3 of the outline's own extent, and refuse a real excess.
 *
 * Scenarios:
 *
 * 1. Range [0, 100]: a knot of 100.1 (allowance 5e-3 x 100.1 = 0.5) is admitted;
 *    one of 101 is refused by `outline`, "outside its declared range".
 * 2. Finite top pole at station 2: a closing knot of -3.55e-15 is admitted and
 *    reads exactly 0 there; one of 0.5 against values of 10 (allowance 0.05) is
 *    refused by `pole knot`, "is not 0 at the pole station".
 * 3. Angle map over [0, 4] (allowance 0.02): station 4.004 reads the endpoint's
 *    value and parameter; station 4.1 "overflows inside the source parameter
 *    domain".
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names accepted relative scalar excess, pole closure and parameter-domain endpoint clamping or refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Constructs and reads outlines and an angle map both slightly and materially outside their declared bounds.
 * @evidence contracts/development/testing.md#independent-expectations A relative 5e−3 of the extent distinguishes 100.1 from 101 and 4.004 from 4.1. The finite pole's 0.05 allowance admits only the tiny negative offset.
 */
export function test_engine_geometry_view_outline_tolerance(): void {
  verify();
}
