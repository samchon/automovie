import { test_motions_handling_human_pocket_take_out as verify } from "../../../../../packages/motions/src/internal/pocket-custody/test_motions_handling_human_pocket_take_out.test";

/**
 * `HumanPocket.takeOut` appends a pick-up of the stowed prop by its handle into
 * the named hand, lifted nothing: the hand leaves the pocket as it closes.
 *
 * Scenario, on a chain for subject `a`: taking `phone` out by `grip` with the
 * right hand appends that `pickUp`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines authored chain expansion to pick up the carried pocket prop by its named site with no lift.
 * @evidence contracts/development/testing.md#behavioral-verification Builds one `takeOut` action on subject a using a phone, grip and right hand and inspects the appended action.
 * @evidence contracts/development/testing.md#independent-expectations The fixture supplies phone, grip and right side explicitly. They must be transferred to the resulting pickup with its zero lift.
 */
export function test_motions_handling_human_pocket_take_out(): void {
  verify();
}
