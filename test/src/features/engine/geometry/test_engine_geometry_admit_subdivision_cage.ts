import { test_engine_geometry_admit_subdivision_cage as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_admit_subdivision_cage.test";

/**
 * `admitSubdivisionCage(cage)` validates a cage and returns level zero: copied
 * positions, the topology, creases as edge sharpness, UVs, and each corner's
 * source parameter (a quad corner at its square corner, any other corner at (0,
 * 0) of its own sub-face).
 *
 * Fixture: quads [0, 1, 4, 3] and [1, 2, 5, 4] of the 3 x 2 unit grid; one UV
 * per vertex.
 *
 * Scenarios:
 *
 * 1. Positions are a copy; the faces are 0, 0, 0, 0, 1, 1, 1, 1 with corners -1
 *    and (u, v) (0,0), (1,0), (1,1), (0,1); UVs null without them.
 * 2. A triangle names its corners 0, 1, 2 at (0, 0).
 * 3. A crease 1-4 at 2 sets that edge's sharpness to 2; UVs and corner UVs come
 *    through.
 * 4. Each refusal: empty positions, no faces, a two-corner face, a corner out of
 *    range, a repeated vertex, a crease 0-0, sharpness 11, a repeated crease, a
 *    crease 0-2 on no edge, UVs without faces, odd UVs, a short UV row, a UV
 *    out of range, one UV on two vertices, an unused UV.
 * 5. Negative face, UV and crease ordinals and a negative sharpness fail at their
 *    authored fields.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes level-zero ownership, quad and triangle parameter conventions, crease and UV transfer, and the invalid cage cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls admitSubdivisionCage on adjacent grid quads and a triangle, observes positions and corner metadata, and changes one topology, numeric or UV rule per refusal.
 * @evidence contracts/development/testing.md#independent-expectations The two listed quads give their face and corner order directly. A triangle starts its three sub-faces at the origin. The declared crease fixes shared-edge sharpness at 2.
 */
export function test_engine_geometry_admit_subdivision_cage(): void {
  verify();
}
