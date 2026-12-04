import { test_motions_compose_manner_pace as verify } from "../../../../../packages/motions/src/internal/phase-clock/test_motions_compose_manner_pace.test";

/**
 * A manner's time scaling: `motionManner.resolve` turns a pace into the tempo
 * `Effort.tempo / pace`, Laban's Time Effort giving `1 − 0.3 time`, and a hold
 * factor `tempo (1 + 0.3 flow)`; `time` stretches the action's clock span by
 * span. Played at a pace, an action keeps its instants' names and order, so its
 * contacts and plants keep their phase, every instant moves to its second times
 * the tempo, and a quantity read at equal phase is equal and changes at the
 * rate divided by the tempo (the chain rule).
 *
 * A clock (`motionClock`) of 3 s with instants `lift` at 1 s, `plant` at 2 s.
 *
 * Scenarios:
 *
 * 1. Pace 2 resolves to tempo and hold 0.5; pace 1 to 1.
 * 2. Played at pace 2 the clock lasts 1.5 s, `lift` at 0.5 s and `plant` at 1 s,
 *    the names in order.
 * 3. Its progress from `lift` to `plant` at equal phase is equal, and its rate
 *    there is doubled.
 * 4. The weary preset (time −0.7, flow 0.3, pace 0.8) resolves to tempo 1.21 / 0.8
 *    = 1.5125, the 1.51 times the time it cites, and hold 1.5125 · 1.09; its
 *    clock keeps every instant's name and order.
 * 5. A performer with elite timing and novice path skill has separate tempo and
 *    extent spreads. Explicit consistency changes the extent spread in this
 *    case.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names pace, ordered scaled instants, equal phase and rate, weary timing and independent skill axes.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves manners with input pace, a preset and a seeded skill record, then reads scaled clocks and compares numerical derivatives at three phases.
 * @evidence contracts/development/testing.md#independent-expectations Pace 2 halves the authored seconds and doubles the progress rate by the chain rule. Weary tempo is 1.21/0.8 and hold multiplies that by 1.09. Fixed draw positions and literal spreads determine timed and spatial variation separately.
 */
export function test_motions_compose_manner_pace(): void {
  verify();
}
