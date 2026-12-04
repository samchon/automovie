import { test_archetype_saloon_door as verify } from "../../../../../packages/archetypes/src/architecture/test_archetype_saloon_door.test";

/**
 * Saloon doors hang at the maker's leaf and opening sizes, each leaf half the
 * opening, and swing out on their gravity hinges.
 *
 * Scenarios:
 *
 * 1. Over 200 seeds the opening is exactly one of the maker's 30, 32 and 36 in,
 *    each drawn, each leaf half of it, 40 in high and 3/4 in thick, its foot 18
 *    to 24 in up (the unbranded sheet, provisional).
 * 2. Each hinge opens the standard hinge's 125 degrees each way; at a quarter turn
 *    a leaf stands out toward `+Z` by its own width from its hinge axis at
 *    mid-thickness, its push face with it, and at a quarter turn back toward
 *    `-Z` as far, less the thickness its hinge stands in front of.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the catalogue openings, leaf dimensions, hinge travel in either direction and both moving push faces.
 * @evidence contracts/development/testing.md#behavioral-verification Measures colliders and contact frames across the seeded opening widths and at the rest and turned hinge poses. It checks both leaves and both signs of travel.
 * @evidence contracts/development/testing.md#independent-expectations Uses 30, 32 and 36 inch openings and the stated maker's leaf dimensions and hinge range. A quarter turn places the broad edge one leaf width from its hinge axis, adjusted by the authored hinge plane and thickness.
 */
export function test_archetype_saloon_door(): void {
  verify();
}
