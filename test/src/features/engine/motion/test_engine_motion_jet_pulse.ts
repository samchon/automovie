import { test_engine_motion_jet_pulse as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_jet_pulse.test";

/**
 * A settled pulse preserves its incoming speed at the next contraction.
 *
 * Scenarios:
 *
 * 1. Unit terminal speed and drag, tanh(power duration) = 1/2, and one
 *    second of glide give inlet speed (sqrt(13) - 1) / 6 from the periodic
 *    momentum balance. Integrating the speed gives 0.9099541673 m per pulse.
 * 2. Refill finishes halfway through the glide. A second pulse repeats the
 *    first in world space, and both ends hold their placement.
 */
export function test_engine_motion_jet_pulse(): void {
  verify();
}
