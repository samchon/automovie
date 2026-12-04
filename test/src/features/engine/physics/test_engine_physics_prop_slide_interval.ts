import { test_engine_physics_prop_slide_interval as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_prop_slide_interval.test";

/**
 * A prop slide requires a forward read window.
 *
 * Scenarios:
 *
 * 1. A reversed or zero-length window refuses even when the prop is holding
 *    on a level plane and would otherwise stop at the start.
 */
export function test_engine_physics_prop_slide_interval(): void {
  verify();
}
