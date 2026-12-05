import { test_engine_geometry_loft_captured_phase as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_loft_captured_phase.test";

/**
 * A native section source bound to a chain's endpoint layers
 * (`AutoMovieEngineLoftSectionSource.bind`) answers
 * `AutoMovieEngineLoftSection.phase` and `.jet` with the complete generating
 * shape.
 *
 * Fixture: radius-2 circles from constant station jets. A rational quadratic
 * arc of half angle a has weight cos a and shoulder w / (1 + w). Oracle: the
 * ray at phase phi from the origin meets the circle of centre (cx, cy) at
 * radius a + b, a = cx cos + cy sin, b = sqrt(4 - cx^2 - cy^2 + a^2),
 * differentiated twice.
 *
 * Scenarios:
 *
 * 1. A plain circle, one centred at (0.2, 0.1) by its support contacts, one with a
 *    split per quarter and one with two pieces per quarter, bound to layers 0
 *    and 10 of an order-4 spline chain: at phases -0.37, 0, 0.23, pi/2, 2.31
 *    and 2 pi, the phase and the jet's p, t and tt match the oracle and each
 *    other within 1e-8 at both endpoints, for the chain and a structured clone
 *    of it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names bound circle sources, multiple piece partitions, endpoint jets and structured-copy preservation.
 * @evidence contracts/development/testing.md#behavioral-verification Binds native sections to two layer endpoints and reads phase and both angular derivatives over the original and copied chains.
 * @evidence contracts/development/testing.md#independent-expectations Ray-circle intersection gives radius a + sqrt(4−cx²−cy²+a²) for the stated projection a. Differentiating it twice yields reference angular jets independent of curve partition.
 */
export function test_engine_geometry_loft_captured_phase(): void {
  verify();
}
