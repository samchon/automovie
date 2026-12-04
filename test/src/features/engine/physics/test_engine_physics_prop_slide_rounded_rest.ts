import { test_engine_physics_prop_slide_rounded_rest as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_prop_slide_rounded_rest.test";

/**
 * A transverse slide may stop in the first representable film second.
 *
 * Scenarios:
 *
 * 1. A tiny across-slope launch at film second 1 has a positive physical
 *    stop duration below half a floating-point step of the film clock.
 *    The stop appears at 1 and subsequent samples hold within 1 nm of release.
 */
export function test_engine_physics_prop_slide_rounded_rest(): void {
  verify();
}
