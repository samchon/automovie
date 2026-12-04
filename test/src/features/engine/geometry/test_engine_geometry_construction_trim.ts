import { test_engine_geometry_construction_trim as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_trim.test";

/**
 * A trim realizes its opening as a loop in its face's chart whose knots are its
 * landmarks' feet.
 *
 * Fixture: a cylinder of radius 0.02 m (stations along -z) and eight landmarks
 * round station 0.05 m, phase 0, at the section's knot phases 0 and plus or
 * minus one knot step, lifted 0.5 mm along the radius. A foot is then straight
 * under its landmark, r (cos phi, sin phi) at its own height: at a knot phase
 * the periodic cubic section meets the circle and its normal is the radius, so
 * this closed form is exact. Limit: twice the feet's solve tolerance, the chord
 * over 1000 (1e-7 m at the 1e-4 m chord), in millimetres.
 *
 * Scenarios:
 *
 * 1. No diagnostic; the loop at each knot evaluates on the cylinder to the
 *    landmark's foot within the limit.
 * 2. The feet shifted 1 mm along the cylinder miss the loop.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names trim-loop landmarks, their radial feet and the shifted negative control.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes a cylinder trim and evaluates the returned chart loop's knots on the surface against the independently constructed landmark feet.
 * @evidence contracts/development/testing.md#independent-expectations At the chosen knot phases the circular spline lies on its source circle and has a radial normal. The foot is radius times the phase unit vector at the landmark's own station.
 */
export function test_engine_geometry_construction_trim(): void {
  verify();
}
