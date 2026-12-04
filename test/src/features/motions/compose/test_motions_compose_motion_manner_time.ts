import { test_motions_compose_motion_manner_time as verify } from "../../../../../packages/motions/src/internal/phase-clock/test_motions_compose_motion_manner_time.test";

/**
 * A manner retimes each clock span, named
 * by the instant that opens it, is stretched by the hold factor when it is a
 * hold, left as it is when it is fixed and stretched by the tempo otherwise.
 *
 * The input clocks are synthetic (`linearMotionClock`); the expected instants
 * are the authored spans multiplied by their own factors and summed.
 *
 * Scenarios:
 *
 * 1. Spans 0, 2, 2 and 2 s opened by `start`, `move`, `hold` and `recover`, at
 *    tempo 0.5 and hold 2 with `hold` a hold and `recover` fixed: `hold` at 1
 *    s, `recover` at 5 s, the end at 7 s.
 * 2. Without named spans the holds are the clock's `ready` and `strokeEnd`: spans
 *    1, 2 and 1 s at tempo 2 and hold 3 give `ready` at 2 s, `strokeEnd` at 8 s
 *    and the end at 11 s.
 * 3. A tempo and a hold of 1 return the clock itself.
 * 4. A hold the clock lacks is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names scaled movement, scaled holds, fixed recovery, default hold names, identity factors and a missing-name refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls motionManner.time on authored synthetic clocks with declared and default hold names, then reads rescheduled seconds and original clock identity.
 * @evidence contracts/development/testing.md#independent-expectations The first clock sums 2×0.5, 2×2 and 2 unchanged seconds to 1, 5 and 7. The default holds produce cumulative seconds 2, 8 and 11 from spans scaled by 2, 3 and 3.
 */
export function test_motions_compose_motion_manner_time(): void {
  verify();
}
