import { test_engine_motion_jet_admission as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_jet_admission.test";

/**
 * Invalid bell geometry and overlapping pulse phases identify the input to change.
 *
 * Scenarios:
 *
 * 1. A zero-radius bell refuses its radius.
 * 2. A positive refill extending past the next contraction refuses its share.
 */
export function test_engine_motion_jet_admission(): void {
  verify();
}
