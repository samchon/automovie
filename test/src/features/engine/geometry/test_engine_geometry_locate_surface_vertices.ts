import { test_engine_geometry_locate_surface_vertices as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_locate_surface_vertices.test";

/**
 * `locateSurfaceVertices` locates every vertex of a subdivided network by
 * patch, patch coordinates and, on a sweep or transition patch, the sweep's
 * domain point, which lies on the sweep near the vertex.
 *
 * Fixtures: the bottle (sweep, heel and base Coons patches) and the tube that
 * changes column count, at the medium tier subdivided twice. Near means within
 * 1 cm: the chart departs 4.6 mm where row spacing changes, against 0.27 m read
 * the wrong way round.
 *
 * Scenarios:
 *
 * 1. Each vertex names its patch; on a sweep or transition patch its sweep, whose
 *    point at the domain point lies within 1 cm, while reading s as u and t as
 *    v puts it over 10 cm away; on a Coons patch no domain point; every patch
 *    is reached.
 * 2. A cage of another network ("not sampled from this network"), a face out of
 *    range, a non-quad corner ("not a quad") and u = 1.5 ("outside 0 to 1") are
 *    refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the subdivided surface coordinates, sweep versus Coons records, swapped-coordinate control and malformed source locations.
 * @evidence contracts/development/testing.md#behavioral-verification Builds and subdivides real networks, locates their vertices and checks public sweep evaluations plus mismatch and range diagnostics.
 * @evidence contracts/development/testing.md#independent-expectations A located domain point must revisit the same swept neighbourhood while the swapped pair does not. The selected 1 cm bound separates the measured chart error from that wrong-frame control.
 */
export function test_engine_geometry_locate_surface_vertices(): void {
  verify();
}
