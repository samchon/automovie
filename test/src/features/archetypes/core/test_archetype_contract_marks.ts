import { test_archetype_contract_marks as verify } from "../../../../../packages/archetypes/src/core/test_archetype_contract_marks.test";

/**
 * An archetype's affordances are drawn as inspection marks: an arrow out of
 * each contact and the outline of its extent, named and grouped so a request
 * selects them.
 *
 * Scenarios:
 *
 * 1. A handle with a length (a chair back's grip) gives two marks: an arrow from
 *    the frame's origin along its `+Y`, as long as asked, and a segment between
 *    the grip's two end sites.
 * 2. A seat (the chair's) gives an arrow and a closed outline through its four
 *    corner sites: front left, front right, back right, back left.
 * 3. A slider with travel (a chest's drawer) gives an arrow and a segment from its
 *    frame to where that frame stands when the drawer is drawn out by its whole
 *    travel.
 * 4. A point contact (a door's hinge) gives the arrow alone, of the default length
 *    when none is asked.
 * 5. Every mark of an affordance is named `<path>/affordance/<id>` and grouped as
 *    `affordance/<kind>`, and the marks of a list come in the list's order.
 * 6. Under a placement every drawn place is the placement applied to the unplaced
 *    one.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads generated marks from real affordances in memory. Compares mark shapes, coordinates, paths and groups before and after placement.
 * @evidence contracts/development/testing.md#independent-expectations Uses the actual site endpoints, seat corners and articulated drawer to set the outlines. The hinge supplies a point with no outline. Arrow direction, length and placement follow the contact frame and caller's request.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the six scenarios and what each pins.
 */
export function test_archetype_contract_marks(): void {
  verify();
}
