import { test_engine_geometry_subdivision_region_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_subdivision_region_admission.test";

/**
 * Regional subdivision fits admit levels from two to six and in-range faces.
 *
 * A single quad has four children at every refinement. A fully anchored region
 * keeps the same fitted output as its uniformly refined square, within the
 * solve tolerance. Levels outside two to six, an out-of-range face and a finite
 * cage whose refinement overflows are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the default and requested depths, an independently fixed region and the malformed and unrepresentable geometry cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public region fitter on one authored cage with indexed UVs, empty and anchored region lists and deliberate domain failures. Reads its actual parameter face count, positions, UVs and equality residual.
 * @evidence contracts/development/testing.md#independent-expectations A quad has four children per level, giving 16, 64 and 4096 at depths 2, 3 and 6. Anchoring all coarse controls leaves the original square. Adjacent finite X coordinates greater than half MAX_VALUE overflow their unscaled sum during edge refinement.
 */
export function test_engine_geometry_subdivision_region_admission(): void {
  verify();
}
