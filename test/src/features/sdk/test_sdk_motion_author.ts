import { test_sdk_motion_author as verify } from "../../integration/sdk/test_sdk_motion_author";

/**
 * Author and play a custom template and a specialized stand through the
 * public SDK.
 *
 * Scenarios:
 *
 * 1. The `pressBell` template adds a head look to the public authoring example.
 *    The bell lies 0.45 m ahead and 0.15 m right of a performer turned 30
 *    degrees, 1.25 m up. Play `quiet` (the shipped stand with zero sway),
 *    `pressBell`, and `quiet` under their own names. The decisive event is
 *    `press`, when the displayed right index fingertip is within 4 cm of the bell.
 * 2. Every pose read at 30 fps is the same in forward, reverse and shuffled
 *    order, the shipped verdict report is clean, and the real-time ratio is
 *    printed.
 * 3. Playing `quiet` twice with the same anchor yields a typed anchor refusal.
 * 4. `pressBell` checks its hold with the public
 *    `AutoMovieMotionHumanRefusal.Bound.within` (0.05 to 2 s), so a 5 s hold
 *    is refused as a shipped law refuses a parameter: kind `parameter` on axis
 *    `hold`, the value, the accepted range and the fix, located on performer
 *    `a`'s first `pressBell`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the custom template, world target, played event, and independently refused inputs.
 * @evidence contracts/development/testing.md#behavioral-verification Package entry points alone prepare the template, place its explicit playings, and read the displayed fingertip and typed refusals.
 * @evidence contracts/development/testing.md#independent-expectations The bell's world position comes from the prescribed stance and offset and the displayed fingertip must be within 4 cm of it. The hold bound and unique-anchor rule set the refusal expectations.
 */
export function test_sdk_motion_author(): void {
  verify();
}
