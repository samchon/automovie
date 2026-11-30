import { assertHumanRestContacts } from "../../internal/assertHumanRestContacts";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A rest holds each palm on the other arm as the other arm moves.
 *
 * Scenarios:
 *
 * 1. With both arms crossed, each palm stays within 15 mm of its upper-arm site at
 *    `placed` and halfway through a 1 s hold.
 * 2. A right palm under the left elbow stays within 15 mm of its site at the same
 *    times, while the left fist stays on the chin.
 */
export async function test_motions_everyday_rest_coupled(): Promise<void> {
  assertHumanRestContacts(await humanFixtureBody("m-average"), [
    ["crossed", "crossed"],
    ["chinRest", "elbowSupport"],
  ]);
}
