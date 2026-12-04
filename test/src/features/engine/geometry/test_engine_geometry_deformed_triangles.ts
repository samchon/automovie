import { test_engine_geometry_deformed_triangles as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_deformed_triangles.test";

/**
 * A deformation is admitted per triangle (`assertDeformedTriangles`): endpoint
 * Jacobians cannot certify the face between them, and orientation is the
 * transported one, not the source normal's.
 *
 * Fixture: the unit right triangle, +z normals; a field of radius 0.25 moving
 * only the origin by (d, d, 0). Every vertex Jacobian is the identity, yet the
 * face's twice-area is 1 - 2d.
 *
 * Scenarios:
 *
 * 1. Indexed, non-indexed, normal-free, reversed (winding and normals) and
 *    flipped-normal inputs: d = 0.2 keeps twice-area 0.6; d = 0.5 collapses
 *    ("nonzero source and output area without overflow"), d = 2 reverses
 *    ("opposes its transported surface orientation"); the input is unchanged.
 * 2. Local scales (0, -2, -2) over radius 1000 turn the face through 180 degrees
 *    with positive determinant: y of vertex 2 is 1 - 2 (1 - 1e-6)^3 < 0 and the
 *    normal turns to -z, admitted.
 * 3. A 1e-80 triangle passes unchanged (no absolute area floor); an empty index
 *    list moves the isolated origin to (2, 2, 0); an empty mesh stays empty.
 * 4. Two coordinates, two indices, index 0.5, -1 or 3, one normal, one point
 *    non-indexed, a collinear triangle and coordinates of 1e200 are refused
 *    ("Mesh deformation"); d = 1e308 overflows the area.
 * 5. The source normal (1, 1, 0) / sqrt(2) through cofactors whose transported
 *    components are about 1.48e308 (finite, norm overflowing) is admitted; an
 *    infinite cofactor is refused by name ("triangle 0 cannot transport its
 *    source orientation through vertex 0").
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names triangle topology and orientation admission, half-turn and extreme arithmetic, and malformed fields and mesh data.
 * @evidence contracts/development/testing.md#behavioral-verification Deforms actual indexed and implicit faces, reads their area and normals, and calls the triangle guard on explicit transported-orientation cases.
 * @evidence contracts/development/testing.md#independent-expectations Moving only the origin by (d, d, 0) gives signed twice-area 1−2d. A half turn preserves orientation under transport. These distinguish a collapse, a reversal and a legitimate rotating face.
 */
export function test_engine_geometry_deformed_triangles(): void {
  verify();
}
