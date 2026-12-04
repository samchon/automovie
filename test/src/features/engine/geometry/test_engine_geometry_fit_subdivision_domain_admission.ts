import { test_engine_geometry_fit_subdivision_domain_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_fit_subdivision_domain_admission.test";

/**
 * A direct subdivision fit admits matching source constraints and in-range
 * source-face ordinals.
 *
 * An anchored unit quad keeps its four original controls and sixteen refined
 * quads. An out-of-range face and an unmatched constraint count are refused at
 * their owning fields before the solve.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the fully anchored control, finite metre and integer domain, and explicit constraint refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls public Geometry.fitSubdivisionDomain on a typed unit quad and invalid variations. Reads both generated topology and finite equality receipt.
 * @evidence contracts/development/testing.md#independent-expectations Hard anchor equality fixes each original unit-square coordinate. Two quad refinements yield 4×4 faces. NaN and sparse slots have no finite value and fractional ids cannot address any source face.
 */
export function test_engine_geometry_fit_subdivision_domain_admission(): void {
  verify();
}
