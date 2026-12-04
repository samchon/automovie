import { test_engine_math_rotation_between as verify } from "../../../../../packages/engine/src/math/test_engine_math_rotation_between.test";

/**
 * `rotationBetween` is the shortest rotation turning one direction onto
 * another, regardless of their lengths; opposite directions turn half a turn
 * about an axis perpendicular to them, and `prepare` fixes the source.
 *
 * Scenarios:
 *
 * 1. +X onto +Y, from any lengths, is a quarter turn about +Z: (0, 0, sqrt(1/2),
 *    sqrt(1/2)).
 * 2. A direction onto itself or either zero direction gives the identity.
 * 3. +X onto -X turns half about +X × +Y = +Z, (0, 0, 1, 0); +Y onto -Y, whose x
 *    is small, turns half about +Y × +X = -Z, (0, 0, -1, 0).
 * 4. A prepared +X source gives the same quarter turn onto +Y, and a prepared
 *    half-length +X source still turns half about +Z onto -X.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers scaled direction turns, zero or parallel fallback, antiparallel axis choice and prepared reads.
 * @evidence contracts/development/testing.md#behavioral-verification Calls rotationBetween on typed directions and reads prepareRotationBetween with the same geometric turns from fixed sources.
 * @evidence contracts/development/testing.md#independent-expectations The positive axes define a quarter turn about +Z. A half turn uses an axis perpendicular to its source, and the written cross products determine the expected sign-equivalent quaternions. Zero and equal directions expect identity.
 */
export function test_engine_math_rotation_between(): void {
  verify();
}
