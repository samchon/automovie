import assert from "node:assert/strict";

import { AutoMovieEngineMotionBound } from "@automovie/engine";

/**
 * Rounds a composed material-speed certificate toward greater travel.
 *
 * Scenarios:
 *
 * 1. A 1 m/s root and a 0.5 rad/s joint on a 2 m lever give 2 m/s.
 * 2. A joint contribution of half an ULP above 1 rounds up to the next float.
 * 3. An unmatched lever or a negative rate cannot certify speed.
 */
export function test_engine_geometry_chain_speed_certificate(): void {
  const speed: typeof AutoMovieEngineMotionBound.chainSpeed =
    AutoMovieEngineMotionBound.chainSpeed;
  assert.equal(speed(1, [0.5], [2]), 2);
  assert.equal(speed(1, [2 ** -53], [1]), 1 + Number.EPSILON);
  assert.equal(speed(1, [], []), 1);
  assert.equal(speed(1, [0.5], []), undefined);
  assert.equal(speed(1, [-0.5], [2]), undefined);
}
