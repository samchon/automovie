import { test_archetype_fixture_articulation as verify } from "../../../../../packages/archetypes/src/architecture/test_archetype_fixture_articulation.test";

/**
 * The fixtures' and appliances' doors and lids move the way the thing does: a
 * toilet lid lowers onto its seat and side-hung doors swing out toward the side
 * they are opened from, each carrying its handle; a door no source gives an
 * opening for stays shut, and a shower valve turns its cartridge's stated
 * travel.
 *
 * Scenarios:
 *
 * 1. A toilet's lid, standing open at rest, lies on the seat ring at its full
 *    travel: its underside at the seat's height and its far edge at the bowl's
 *    front, within a millimetre.
 * 2. A fridge's door at its full travel, 90 degrees, stands out toward `+Z` from
 *    its `+X` hinge edge by the fridge's width, its handle with it; the freezer
 *    door at rest is unmoved.
 * 3. A washing machine's door opens the maker's 160 degrees, and opened square it
 *    stands out toward `+Z` from its `-X` hinge edge by its own width.
 * 4. A microwave's door states no travel: any travel but 0 is refused.
 * 5. A washbasin mixer's lever turns GROHE's 50 degrees each way, swinging its
 *    front toward `+X` and, turned back by its reverse, as far toward `-X`, and
 *    lifts GROHE's 39 degrees, raising its front; lifted after turning, it
 *    lifts in its turned plane.
 * 6. A shower's valve turns the pressure-balance cartridge's 150 degrees from
 *    closed to full hot: turned 150 degrees, its grip frame has turned 150
 *    degrees about its own `+Y`, out of the wall, and its place is unmoved; a
 *    turn of 151 degrees is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes lid and door motion, both hinge edges, carried grips and the resting door without a travel range.
 * @evidence contracts/development/testing.md#behavioral-verification Articulates actual generated fixtures and measures their moving colliders and contacts. Opposite hinge placements, a stationary sibling door and a control with no opening range exercise different ownership cases.
 * @evidence contracts/development/testing.md#independent-expectations A leaf turned 90 degrees reaches one leaf width beyond its hinge axis. The stated maker travel limits and one millimetre tolerance give the door and refusal expectations.
 */
export function test_archetype_fixture_articulation(): void {
  verify();
}
