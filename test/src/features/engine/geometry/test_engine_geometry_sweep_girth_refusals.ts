import { test_engine_geometry_sweep_girth_refusals as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_sweep_girth_refusals.test";

/**
 * Without a declared perimeter the subdivided limit falls short of a ring's
 * girth, and `sampleSurfaceNetwork` refuses a perimeter on a ring that cannot
 * hold it.
 *
 * Fixture: the elliptic girth tube (exponent 2); its middle ring's section
 * perimeter is the 4096-segment polyline of the compiled sweep at u = 0.5.
 *
 * Scenarios:
 *
 * 1. Without a perimeter, the medium-tier limit's perimeter at u = 0.5 falls more
 *    than 2 mm short of the section's.
 * 2. A perimeter of -1 ("positive and finite"), one beside positions ("both
 *    positions and a perimeter"), on a ring of three edges that does not run
 *    once round ("once round one sweep at one u"), on the open end's ring and
 *    beside a count-changing band's corners ("not a regular interior vertex"),
 *    and two rings at one u ("share one u") are refused at the medium tier.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names shrinkage without a perimeter and incompatible or invalid ring declarations.
 * @evidence contracts/development/testing.md#behavioral-verification Samples the plain elliptic tube and then supplies each malformed perimeter to the real network sampler.
 * @evidence contracts/development/testing.md#independent-expectations The compiled section's dense perimeter gives an independent source reference. A perimeter needs one complete regular interior sweep ring at a distinct station, not an open or ambiguous control.
 */
export function test_engine_geometry_sweep_girth_refusals(): void {
  verify();
}
