import { test_engine_kinematics_prescribed_twist_placed as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_prescribed_twist_placed.test";

/**
 * A prescribed hinged arm whose seed carries a twist takes that twist, clamped
 * to the forearm's range, with no solve: a caller placing a limb between keys
 * reads the twist from its prepared curve, as it reads the swivel. The arm
 * starts straight on +Z, with a fixed shoulder and wrist, and the forearm turns
 * about Z within ±90 degrees. The demand is Rz(0.02°) Ry(0.277 rad), whose
 * solved twist would be its axial share, 0.02 degrees.
 *
 * Scenarios:
 *
 * 1. A seed twist of 20 degrees places the forearm at exactly 20, not at the
 *    demand's share.
 * 2. A seed twist of 120 degrees places it at the range's end, 90.
 * 3. A seed twist of -35 degrees, read after the others, places it at exactly
 *    -35.
 */
export function test_engine_kinematics_prescribed_twist_placed(): void {
  verify();
}
