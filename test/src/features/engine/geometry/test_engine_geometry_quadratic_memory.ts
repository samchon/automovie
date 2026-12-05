import { test_engine_geometry_quadratic_memory as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_quadratic_memory.test";

/**
 * A quadratic solve receives fresh, aligned workspace views.
 *
 * Scenarios:
 *
 * 1. Eight bytes give address zero and two views of a zeroed buffer.
 * 2. Nine bytes round to sixteen. A larger workspace has an addressable
 *    last integer slot, and invalid byte counts cannot allocate it.
 * 3. Separate solves have independent buffers even when previous views remain.
 */
export function test_engine_geometry_quadratic_memory(): void {
  verify();
}
