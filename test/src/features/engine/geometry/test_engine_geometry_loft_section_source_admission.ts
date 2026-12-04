import { test_engine_geometry_loft_section_source_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_loft_section_source_admission.test";

/**
 * Bind only complete endpoint families and prepare representable native phase
 * interpolation. A valid basis and four-quarter native endpoint retain their
 * numeric data; out-of-domain endpoint or station data is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two endpoint variants, the required rows, finite station conversion and explicit conic fixture.
 * @evidence contracts/development/testing.md#behavioral-verification Calls actual bind, endpoint and phase prepare/read with malformed families, copied invalid bindings, unrepresentable spacing and derivative maps, and verifies the admitted station's exact weights and point.
 * @evidence contracts/development/testing.md#independent-expectations Concentric circular sections of radii 8 and 12 have midpoint radius 10. Two natural knots give linear cardinal weights with slopes -1 and 1 and zero curvature; the supplied first and second coordinate derivatives scale those rows explicitly.
 */
export function test_engine_geometry_loft_section_source_admission(): void {
  verify();
}
