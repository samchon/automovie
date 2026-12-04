import { test_engine_geometry_sweep_girth as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_sweep_girth.test";

/**
 * A ring that declares a perimeter holds the subdivided limit surface's
 * perimeter along it, to 0.5 mm, at 8, 12 and 16 columns (lowest, low and
 * medium tiers).
 *
 * Tube: swelling to its middle; the perimeter of a section is measured by the
 * 4096-segment polyline of the compiled sweep.
 *
 * Scenarios:
 *
 * 1. An elliptic section (exponent 2) with its middle ring declaring the sweep's
 *    own perimeter holds it at all three tiers.
 * 2. A rounded-rectangle section (exponent 4) does the same.
 * 3. Rings at u 0.375, 0.5 and 0.625 declaring 3 percent more, the same and 2
 *    percent less than the sweep's own perimeters, a row apart at the medium
 *    tier, all hold together.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the subdivided perimeter tolerance, three sampling tiers and simultaneous different requested lengths.
 * @evidence contracts/development/testing.md#behavioral-verification Compiles real elliptic and rounded-rectangle sections and measures the resulting subdivided limit rings against authored targets across tiers.
 * @evidence contracts/development/testing.md#independent-expectations A dense 4096-edge polyline supplies independent source perimeter. The declared percentages alter it by known factors, and the 0.5 mm bound tests each ring separately.
 */
export function test_engine_geometry_sweep_girth(): void {
  verify();
}
