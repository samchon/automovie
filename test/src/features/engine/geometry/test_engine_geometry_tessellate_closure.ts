import { test_engine_geometry_tessellate_closure as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_tessellate_closure.test";

/**
 * `tessellate` gives every solid primitive a closed, outward-wound surface
 * whose volume is its lattice's closed form.
 *
 * Fixtures: a 0.4 x 0.6 x 0.2 box, spheres of radius 0.5 and 0.2, a cylinder
 * and a cone of radius 0.3 and height 1, a capsule of radius 0.2 and height 1,
 * and a 2 x 3 plane. A round primitive's section is the regular 16-gon of area
 * (16 / 2) r^2 sin(2 pi / 16); the sphere lattice is twelve latitude bands,
 * each a 16-gon frustum. Positions weld on a 1e-9 grid (ring seams recompute
 * cos and sin of 2 pi with float error).
 *
 * Scenarios:
 *
 * 1. Every welded nondegenerate edge of each solid has exactly two triangles.
 * 2. The cylinder's volume is the 16-gon prism, the cone's a third of it, the
 *    sphere's the frustum sum, the capsule's that sum plus its 16-gon body
 *    prism, within 1e-12; every capsule vertex lies 0.2 from its axis segment.
 * 3. Every solid's volume is positive (outward winding), and every nondegenerate
 *    triangle of the solids and the plane agrees with its authored normals.
 * 4. Normals are unit; the cone's side normals carry the slant -0.3 / hypot(1,
 *    0.3) in y.
 * 5. The plane encloses zero volume.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names closed welded incidence, positive signed volumes, normal agreement, capsule axis distance and zero-volume plane.
 * @evidence contracts/development/testing.md#behavioral-verification Collects meshes from the actual primitive tessellator and examines indexed edges, signed volumes, winding and emitted normals.
 * @evidence contracts/development/testing.md#independent-expectations The fixed 16-gon and twelve latitude bands determine prism, cone and frustum volumes independently. Only the plane has zero volume, and cone normals follow the radial slant.
 */
export function test_engine_geometry_tessellate_closure(): void {
  verify();
}
