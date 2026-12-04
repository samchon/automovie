import { test_engine_motion_key_channels as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_key_channels.test";

/**
 * Binds typed samples on one immutable clock.
 *
 * Scenarios:
 *
 * 1. Nonuniform scalar and vector channels share exact values and one-sided key rates.
 * 2. Duplicate mixed demands agree with standalone reads in shuffled order.
 * 3. Source and returned vector mutations leave prepared results intact.
 * 4. Empty selections, empty channels, invalid slots and misalignment use the typed paths.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names shared clock, mixed demands, mutation and refusal scenarios.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares aligned public channels and samples their shared clock and standalone equivalents.
 * @evidence contracts/development/testing.md#independent-expectations The nonuniform keys fix both one-sided limits. Tuple assignments expose erased types and shuffled reads expose retained state.
 */
export function test_engine_motion_key_channels(): void {
  verify();
}
