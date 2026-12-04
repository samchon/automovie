import { test_archetype_handhold_cell_front as verify } from "../../../../../packages/archetypes/src/architecture/test_archetype_handhold_cell_front.test";

/**
 * Transit handholds stand at the federal rule's diameter and the bus
 * specification's height, and a cell front at the detention maker's bars and
 * centres.
 *
 * Scenarios:
 *
 * 1. A pole and an overhead rail are 1 1/4 to 1 1/2 in across (49 CFR 38.29), the
 *    pole up to and the rail at 70 in (the Duluth specification's least).
 * 2. Over 200 seeds a strap is exactly one of HAPPICH's six, its loop foot 625 or
 *    673 mm below the rail with its own clamping piece's mass, 100, 125 or 150
 *    g and 110, 135 or 160 g, each drawn.
 * 3. A cell front has 7/8 in bars at 4 in centres to 8 ft, each a `bar` contact as
 *    long as the grille, as many as fit inside the cell's width and centred on
 *    it: 7 across the reference's 2 ft 4 in door (Illinois 720.160) and 24
 *    across an 8 ft cell; a width too narrow for two bars is refused on
 *    `width`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the pole and overhead rail diameter, six strap options, grille span and bar spacing, and the width refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Measures public colliders and named contacts throughout the seed sweep. The hanging strap's drop and mass must match one whole catalogue entry. The grille cases compare different widths and a too-narrow refusal.
 * @evidence contracts/development/testing.md#independent-expectations Uses the cited rule and bus specification for rail dimensions, HAPPICH's six paired sizes and weights, and the stated 4 inch grille centres. Seven bars fit the reference door and 24 fit an 8 foot cell.
 */
export function test_archetype_handhold_cell_front(): void {
  verify();
}
