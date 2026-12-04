import { test_engine_motion_playback_time as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_playback_time.test";

/**
 * Pin playback state and differential by parent approach.
 *
 * Scenarios:
 *
 * 1. A repeat seam selects its closing and opening endpoints independently.
 * 2. A mirror turn preserves its source state and reverses its differential.
 * 3. Window and source boundaries pin the interior state and hold it outside.
 * 4. A point window makes its selected state constant across requests.
 * 5. A stored non-dyadic first seam differs from the nominal leg arithmetic.
 * 6. Prepared playback reads only the requested second, in any order.
 * 7. Affine composition and half-open membership precede native clip reads.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the differentiated approaches, boundary holds, point ownership, rounding and reordered reads.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public clock, membership, placement and native clip readers with direct typed fixtures and checks a collapsed leg refusal.
 * @evidence contracts/development/testing.md#independent-expectations The placement 10 + 2t takes four parent seconds per leg with rate 0.5. Reflection negates that rate. The literal first seam 0.18000000000000002 is the forward image of 0.4.
 */
export function test_engine_motion_playback_time(): void {
  verify();
}
