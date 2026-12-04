import { test_engine_physics_prop_slide as verify } from "../../../../../packages/engine/src/internal/physical-prop/test_engine_physics_prop_slide.test";

/**
 * A prop sliding on a plane keeps Coulomb's closed forms.
 *
 * Scenarios:
 *
 * 1. From rest on a 30° slope with friction 0.2 it accelerates at
 *    g (sin 30° − 0.2 cos 30°) = 3.204763 m/s² and has slid 6.409527 m down it
 *    after 2 s, never resting.
 * 2. Thrown at 3 m/s on level ground with friction 0.5 it slows at 0.5 g, is at
 *    0.679350 m after 0.3 s and rests at 0.611830 s, 0.917745 m on, held there.
 * 3. Thrown 2 m/s straight up a 30° slope with friction 0.7 it slows at
 *    g (sin 30° + 0.7 cos 30°) and rests after 0.184361 s, 0.184361 m up.
 * 4. Negative friction, a downward normal and excessive normal speed refuse.
 * 5. An uphill reversal reports the solved zero-rate second with or without
 *    friction. A window ending before the zero leaves the event absent.
 * 6. A transverse launch exposes its original moving cubic intervals and
 *    stops at its Coulomb event within the 1 mm film refinement.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Lists the slope, friction, direction, clock and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises the public prop slide plan and reads its positions, rates, intervals, rest and uphill turn.
 * @evidence contracts/development/testing.md#independent-expectations Derives straight travel and event times from tangential force, checks transverse motion against its integral, and reconstructs the original Hermite midpoint from its retained endpoints.
 */
export function test_engine_physics_prop_slide(): void {
  verify();
}
