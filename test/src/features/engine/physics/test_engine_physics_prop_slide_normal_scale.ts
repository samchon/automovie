import { test_engine_physics_prop_slide_normal_scale as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_prop_slide_normal_scale.test";

/**
 * A transverse slide keeps its direction when the supplied normal is scaled.
 *
 * Scenarios:
 *
 * 1. A plane with equal normal components has grade √2. At twice that
 *    friction, a transverse launch rests at the angle-dependent second.
 * 2. An equal-component normal scaled to 1e308 describes the same plane.
 */
export function test_engine_physics_prop_slide_normal_scale(): void {
  verify();
}
