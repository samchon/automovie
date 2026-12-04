import { test_archetype_elevator as verify } from "../../../../../packages/archetypes/src/architecture/test_archetype_elevator.test";

/**
 * A lift car is the ADA's accessible centred-door car at the KONE guide's
 * heights, and its two leaves clear the entrance by sliding apart.
 *
 * Scenarios:
 *
 * 1. The inside is 80 in wide and 54 in from the back wall to the door, the front
 *    returns 51 in from it, the clear width inside the regulation's tolerance;
 *    over 200 seeds the inside height and the door's height are exactly one of
 *    KONE's car heights and one of its door heights below it, every such pair
 *    drawn.
 * 2. The entrance's width and height are the clear opening, below the roof.
 * 3. At rest the leaves fill the opening, meeting at the middle; at full travel
 *    each has slid out by half the clear width, leaving the opening free.
 * 4. The landing call button lies within ADA 308's 15 to 48 in reach, on the `+X`
 *    front return beside the opening, facing the landing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes car and door catalogue heights, clear opening, closed and fully open leaves and call-button reach.
 * @evidence contracts/development/testing.md#behavioral-verification Measures generated car space and contact frames across sampled models. Articulating both door leaves checks that each slides clear of the opening, and the button frame must lie on the landing-side return.
 * @evidence contracts/development/testing.md#independent-expectations Uses ADA Table 407.4.1 and the stated KONE height combinations. Each door leaf moves by half the clear opening's width. Section 308 gives the stated 15 to 48 inch call-button reach.
 */
export function test_archetype_elevator(): void {
  verify();
}
