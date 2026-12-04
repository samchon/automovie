import { checks } from "../../../../../packages/engine/src/geometry/test_engine_geometry_solid_mesh_boundary.test";

/**
 * A narrow turn in a periodic boundary keeps the original covered edges.
 *
 * Scenarios:
 *
 * 1. A five-corner boundary across the phase seam has a collinear or nearly
 *    collinear station subdivision. At unit, minute and huge station scales,
 *    three triangles fill it with positive areas and preserve the edge lifts.
 * 2. A walk declaring the same global edge on two different relative covers is
 *    refused before its triangles can project to one indexed edge.
 * 3. Two constraints cross only after lifting across the phase seam. They are
 *    refused without the intersection's shared vertex and split around it when
 *    it is supplied.
 */
export function test_engine_geometry_solid_mesh_boundary(): void {
  for (const [, verify] of checks) verify();
}
