import { test_engine_kinematics_inspection_marks as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_inspection_marks.test";

/**
 * Kinematic inspection marks: `markRomOvershoot(entries)` flags each joint past
 * its range at `<path>/rom`; `markBalance(props)` draws the centre at
 * `<path>/com`, flagged when it lies outside the base of support, and that
 * base, the XZ convex hull of the support points, at `<path>/support`.
 *
 * Scenarios:
 *
 * 1. Overshoots 0, 5 and Infinity: marks for the second and third only, kind
 *    "rom", label "range overshoot", colour 0x556b2f, flagged, at the joint.
 * 2. Negative overshoots, -1 and the least negative double, are refused.
 * 3. Support on (0,0,0), (1,0,0), (0,0,1) and a fourth point inside: the base is a
 *    closed polyline of the three hull points; the centre (0.2, 1, 0.2) is
 *    unflagged, (2, 1, 2) flagged.
 * 4. One support point draws a point and two a segment; none is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers ROM markings and support hull marks, including no-fault entries, flagged centres and malformed inputs.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the ROM and balance mark owners with direct entries and support points, then inspects paths, flags, shapes and errors.
 * @evidence contracts/development/testing.md#independent-expectations Only strictly positive or infinite overshoots in the fixture mark the joint. The three outer points define the support triangle. A point inside and one outside distinguish flagging, while one or two support points have known dimensionality.
 */
export function test_engine_kinematics_inspection_marks(): void {
  verify();
}
