import { test_engine_geometry_construction_top as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_top.test";

/**
 * A part whose fullness is its top view (`IAutoMovieConstructionTop`) draws
 * each quarter at that view's shoulder: every layer publishes it, and the
 * ellipse's shoulder sqrt 2 - 1 draws the box's ellipse (Liming's conic), a
 * circle for a square box.
 *
 * Fixture: a cylinder of radius 0.02 m and length 0.1 m whose four top
 * shoulders are constant outlines, realized without its skin. Bound: the
 * periodic cubic section's error (`ConstructionChecks.polarSpline`) plus 1e-9
 * of the length.
 *
 * Scenarios:
 *
 * 1. At shoulder sqrt 2 - 1: no diagnostic, every layer's four shoulders equal it
 *    within 1e-12, and the surface at every station and 64 phases stands the
 *    radius from the axis within the bound.
 * 2. At shoulder 0.6 some point departs from the circle past the bound.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names layer shoulders, the circular radius check and a noncircular positive shoulder control.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes the same view tube at the ellipse shoulder and at 0.6, then reads each layer and sampled surface radius.
 * @evidence contracts/development/testing.md#independent-expectations Liming's conic for a square box with shoulder √2−1 is a circle of the box radius. The independent periodic spline limit bounds the read error.
 */
export function test_engine_geometry_construction_top(): void {
  verify();
}
