import { test_motions_compose_prepared_curve as verify } from "../../../../../packages/motions/src/internal/prepared-tracks/test_motions_compose_prepared_curve.test";

/**
 * `prepareHumanCurve` turns a channel's keys into polynomial coefficients by
 * segment, value and ascending power of the segment's own seconds, taking
 * every tangent from the engine's key curve.
 *
 * Scenarios:
 *
 * 1. Three scalar stops hold minimum-jerk quintics, `Δ(10u³ - 15u⁴ + 6u⁵)` with
 *    `u = t / h`, on segments of 1 and 2 seconds.
 * 2. A stop, a velocity key of rate 1 and a stop hold the cubic Hermites
 *    `2t² - t³` and `1 + t + t² - t³`, at degree 3.
 * 3. A vector's two stops hold each axis's quintic over 2 seconds.
 * 4. A quarter turn about z between two stops holds the rotation vector's
 *    quintic from the identity origin.
 * 5. One key holds its value at degree 0.
 * 6. An angle from 170 to -170 degrees turns the short way, 20 degrees.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads the coefficients prepareHumanCurve returns for scalar, vector, rotation, single-key and angular channels.
 * @evidence contracts/development/testing.md#independent-expectations Quintic and Hermite coefficients are expanded by hand from Flash-Hogan's minimum jerk and the cubic Hermite basis.
 */
export function test_motions_compose_prepared_curve(): void {
  verify();
}
