import { test_archetypes_core_draw_provenance as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_core_draw_provenance.test";

/**
 * An explicitly derived dimension replaces its earlier band or catalogue
 * figure.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two replaced fields, the unchanged model selection and the surviving sources of other dimensions.
 * @evidence contracts/development/testing.md#behavioral-verification Uses real band, catalogue and derived dimension readers in one public draw session. Compares actual values and the complete provenance maps after recording both replacements.
 * @evidence contracts/development/testing.md#independent-expectations The fixture keeps length in a one-to-two metre band and depth at the catalogue's 0.4 metres. Literal replacements are 1.25 metres wide and 3 kilograms. Each one keeps only its original unit while the separately selected catalogue name remains recorded.
 */
export function test_archetypes_core_draw_provenance(): void {
  verify();
}
