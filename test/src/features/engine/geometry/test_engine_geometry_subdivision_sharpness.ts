import { test_engine_geometry_subdivision_sharpness as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_subdivision_sharpness.test";

/**
 * Semi-sharp creases after DeRose, Kass and Truong (1998):
 * `decaySubdivisionSharpness(s)` lowers a sharpness by one per step, never
 * below 0, keeping the infinite 10; `subdivisionEdgeSmoothness(s)` is the
 * smooth edge rule's share, 1 - s below 1 and 0 from 1 up.
 *
 * Scenarios:
 *
 * 1. Decay: 0 and 0.5 to 0, 2.5 to 1.5, 10 and 12 to 10.
 * 2. Smoothness: 0 to 1, 0.25 to 0.75, 1, 3 and 10 to 0.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names finite crease decay, persistent sentinel and fractional transition weights.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public sharpness and smoothness functions on boundary, fractional and extreme cases.
 * @evidence contracts/development/testing.md#independent-expectations The decay step subtracts one and clamps at zero, preserving the sentinel. The smooth fraction below one is its complement and becomes zero at one.
 */
export function test_engine_geometry_subdivision_sharpness(): void {
  verify();
}
