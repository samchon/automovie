import { test_engine_physics_physical_shape_normal as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_physical_shape_normal.test";

/**
 * A collider's outward normal at a point of its surface.
 *
 * Scenarios:
 *
 * 1. A sphere's normal is its radius through the point, and a capsule's runs from
 *    the nearest point of its axis, on its side and on its cap, under a turned
 *    pose.
 * 2. A box's and a cube hull's normal in the middle of a face is that face's
 *    normal.
 * 3. On a box's edge the normal bisects the two faces' normals.
 * 4. Carried 1 mm at a time over a box's edge from one face to the next, the
 *    normal turns by under 10 degrees a step, where a face's own normal would
 *    step by 90.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes outward normals on smooth shapes and blended edge normals on a box.
 * @evidence contracts/development/testing.md#behavioral-verification Places sphere, capsule, box and hull fixtures and queries face, cap and edge points as well as a sequence across a box edge.
 * @evidence contracts/development/testing.md#independent-expectations Radial vectors, face directions and the two-face bisector specify the exact cases. A 1 mm step across the edge has an angular bound below 10 degrees.
 */
export function test_engine_physics_physical_shape_normal(): void {
  verify();
}
