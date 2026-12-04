import { checks } from "../../../../../packages/engine/src/geometry/test_engine_geometry_solid_split.test";

/**
 * Close both halves of a plane cut without filling voids or joining fragments.
 *
 * Scenarios:
 * 1. Split a hollow square prism through its bore. Both halves retain the
 *    bore, have equal volume, and share caps with opposite normals.
 * 2. Move the cut across a U prism so that one half has two components.
 * 3. Replay both outputs, refuse a plane through a source vertex, and return
 *    no mesh for the empty half of a plane outside the solid.
 */
export function test_engine_geometry_solid_split(): void {
  for (const [, verify] of checks) verify();
}
