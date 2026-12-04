import { checks } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_boundary_cycles.test";

/**
 * Read ordered source vertices along the rims of an indexed material surface.
 *
 * Scenarios:
 * 1. A regular 3-by-2 soft panel exposes its six outside lattice vertices
 *    through the mesh topology entry. The ordinary summary omits cycles.
 * 2. One connected panel with two independent holes has three oriented rims.
 *    The outer cycle follows the panel's winding and both holes oppose it.
 * 3. A flipped neighbor still has a boundary component, but its stored winding
 *    gives no consistent directed cycle.
 * 4. Two coincident panels with different material vertex identities keep
 *    separate source indices for their rims.
 */
export function test_engine_geometry_mesh_boundary_cycles(): void {
  for (const [, verify] of checks) verify();
}
