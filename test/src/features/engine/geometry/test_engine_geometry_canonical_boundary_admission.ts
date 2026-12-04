import { test_engine_geometry_canonical_boundary_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_canonical_boundary_admission.test";

/**
 * Exact boundary addresses and interval incidence share the unit domain.
 *
 * The midpoint below the smallest positive binary64 has distinct exact identity
 * even though it rounds to zero. A decreasing map retains authored anchors and
 * locates an interior target. Two reversed fine intervals oppose their coarse
 * neighbour. Gaps remain diagnostics. Coordinates outside [0, 1], invalid keys
 * and empty or repeated identities throw.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the rounding tie, the descending map, directed coarse and fine incidence, an interior gap and the malformed input refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls phase, local, compare, inverse and partition through the public Engine owner with authored scalars, callback anchors and intervals. Checks exact keys, numbers and atom records.
 * @evidence contracts/development/testing.md#independent-expectations Half the least positive binary64 is 2 to the power -1075 and rounds to even zero. A decreasing affine map has inverse one minus its value. Reversing each fine interval changes its walk to -1, giving exactly one opposing use for each half interval.
 */
export function test_engine_geometry_canonical_boundary_admission(): void {
  verify();
}
