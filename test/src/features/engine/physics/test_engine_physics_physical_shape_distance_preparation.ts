import { test_engine_physics_physical_shape_distance_preparation as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_physical_shape_distance_preparation.test";

/**
 * Prepared distance readers reuse geometry and preserve gaps at extreme scales.
 *
 * Scenarios:
 *
 * 1. The composed center is y=2.5 and the unit half-length ends at y=3.5. A later
 *    parent translation cannot move the prepared capsule.
 * 2. A bare point at y=4 reads 1/2 minus the 1/4 radius. At a point one metre
 *    sideways from the axis, a 1/8 taper reads 5/8.
 * 3. The center reads -1/4 after either distance branch and reverse queries
 *    recover the same bare-axis result. The axis and all offsets are dyadic.
 * 4. A tapered segment beside a raw cube reads 1/8 m. Preparing the shape reads
 *    its input points once across placements and queries.
 * 5. A hull saved without packed planes reads that field once at preparation.
 *    A segment through its centre reads a depth of 1/2 m in either direction.
 * 6. Two unit spheres 1e200 m apart have a gap within 1e185 m of 1e200 m.
 * 7. A sphere of radius 1e-200 m sits 3e-200 m from a cube's centre on its
 *    X axis. The face at X = 1e-200 m leaves a gap in [0.999e-200, 1.001e-200] m.
 *    Preparation reads the X extent at most once per corner and once for
 *    the solid query's copy.
 * 8. A signed minimum across unit spheres and a box keeps the cutoff for a
 *    separated pair, reads a touching pair and keeps the deepest penetration.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the fixed capsule placement, reused hull geometry and pair distance at extreme scales.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a capsule reader before mutating its parent. Counts hull reads during preparation and across shuffled queries, and box extent reads while preparing a pair. Reads pairs where squared distances overflow or underflow.
 * @evidence contracts/development/testing.md#independent-expectations The capsule centre, half-length and radius give the point gaps directly. The sphere pair subtracts both radii from the centre separation. The tiny sphere's surface is 1e-200 m beyond the cube's right face.
 */
export function test_engine_physics_physical_shape_distance_preparation(): void {
  verify();
}
