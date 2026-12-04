import { test_engine_math_midpoint as verify } from "../../../../../packages/engine/src/math/test_engine_math_midpoint.test";

/**
 * `midpoint` is the binary64 mean of two coordinates and stays finite where the
 * sum overflows.
 *
 * Scenarios:
 *
 * 1. Ordinary pair: (2, 4) is 3 and (-6, 2) is -2.
 * 2. Two equal largest doubles give that double, positive and negative.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers the ordinary midpoint and the finite result at both signed extremes of binary64.
 * @evidence contracts/development/testing.md#behavioral-verification Calls midpoint directly with two ordinary endpoint pairs and with identical largest finite endpoints of each sign.
 * @evidence contracts/development/testing.md#independent-expectations The real midpoints of (2, 4) and (-6, 2) are 3 and -2. Identical endpoints have their own value as midpoint even when their sum overflows.
 */
export function test_engine_math_midpoint(): void {
  verify();
}
