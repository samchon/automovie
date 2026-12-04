import { test_engine_kinematics_resolve_pose as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_resolve_pose.test";

/**
 * A prepared skeleton rig walks from its root, composing each bone's rest
 * offset with its pose rotation, to the world position of every bone.
 *
 * Scenarios:
 *
 * 1. At rest the offsets add: hips (0, 1, 0), spine (0, 1.5, 0), arm (0.2, 1.5,
 *    0).
 * 2. A root translation of (1, 0, 0) shifts every bone by +1 in X.
 * 3. A bone whose parent is undeclared is left out, and a skeleton with no root
 *    resolves to nothing.
 * 4. With the humanoid axis table, 40 degrees of upper-arm flexion is a rotation
 *    about +Y, (0, sin 20, 0, cos 20); without it, about +X.
 * 5. A 90 degree twist of the spine about +Y carries its child's offset (0.2, 0,
 *    0) to (0, 0, -0.2), so the arm sits at (0, 1.5, -0.2).
 * 6. A prepared rig lends separate scratch when the source reads that rig again.
 *    The nested and enclosing roots retain their own positions.
 * 7. A demand reads its own rig's captured pose. A copied rig, a copied reading
 *    and a reading from a different rig fail their ownership checks.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers root and parent transforms, unavailable topology and the difference between default and supplied clinical axes.
 * @evidence contracts/development/testing.md#behavioral-verification Reads rest, translated and twisted poses from a prepared literal rig, checks orphaned and rootless rigs, and tests the supplied humanoid axis table.
 * @evidence contracts/development/testing.md#independent-expectations Rest offsets add in order. A +Y quarter turn sends the child's +X offset to -Z. The supplied basis makes the upper arm's 40-degree turn use Y while the default uses X.
 */
export function test_engine_kinematics_resolve_pose(): void {
  verify();
}
