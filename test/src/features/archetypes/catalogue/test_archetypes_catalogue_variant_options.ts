import { test_archetypes_catalogue_variant_options as verify } from "../../../../../packages/archetypes/src/core/test_archetypes_catalogue_variant_options.test";

/**
 * Keeps selecting fields on the asset modes that can admit them.
 *
 * Scenarios:
 *
 * 1. Accepted options draw the actual hinges or slider, fitting models,
 *    seated widths, bin handle and vehicle contact geometry.
 */
export function test_archetypes_catalogue_variant_options(): void {
  verify();
}
