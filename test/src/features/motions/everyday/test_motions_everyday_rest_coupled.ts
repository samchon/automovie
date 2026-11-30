import { assertHumanRestContacts } from "../../internal/assertHumanRestContacts";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A rest holds each palm on the other arm as the other arm moves.
 *
 * Scenarios:
 *
 * 1. With both arms crossed, each palm stays within 15 mm of the front of the
 *    other upper arm as displayed (the point of its shoulder-to-elbow axis
 *    level with the palm, moved the measured upper-arm radius toward the
 *    heading) at `placed` and halfway through a 1 s hold.
 * 2. A right palm under the left elbow stays within 15 mm of its site at the same
 *    times, while the left fist stays on the chin.
 */
export async function test_motions_everyday_rest_coupled(): Promise<void> {
  assertHumanRestContacts(await humanFixtureBody("m-average"), [
    ["crossed", "crossed"],
    ["chinRest", "elbowSupport"],
  ]);
}
