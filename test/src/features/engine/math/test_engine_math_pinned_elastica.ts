import { test_engine_math_pinned_elastica as verify } from "../../../../../packages/engine/src/math/test_engine_math_pinned_elastica.test";

/**
 * `pinnedElastica` gives the closed forms of a pinned-pinned elastica in its
 * parameter m: the chord-to-arc ratio 2E(m)/K(1 - m) - 1, its inverse, the
 * tangent angle 2 asin(sqrt(m) sn(K(1 - 2s), m)) at arc share s, and the
 * end-to-end curvature 4 sqrt(m) K(1 - m) / L.
 *
 * Scenarios:
 *
 * 1. M = 0 is the straight rod: chord ratio 1, no slope, no curvature; a ratio of
 *    1 or more maps back to m = 0.
 * 2. The inverse recovers m = 0.5 from its own chord ratio, and at m = 0.5 a 2 m
 *    rod curves by 4 sqrt(1/2) K(1/2) / 2.
 * 3. At m = 0.5 the end slope is 2 asin(sqrt(0.5)) = pi / 2 and the midpoint is
 *    flat, by sn(K) = 1 and sn(0) = 0.
 * 4. The ratio cannot reach the chord of the most bent parameter `HIGHEST`: that
 *    ratio itself is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers straight and bent pinned rods, the parameter inverse, tangent landmarks and the fully bent refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the chord, slope, curvature and inverse functions with explicit parameters and a two-metre length. The inverse also reads the actual chord at one half.
 * @evidence contracts/development/testing.md#independent-expectations The straight case gives ratio one and zero slope and curvature. The fixed value of K(1/2), the end sine value of one and the midpoint value of zero give independent bent curvature and slope references. The inverse round trip checks consistency.
 */
export function test_engine_math_pinned_elastica(): void {
  verify();
}
