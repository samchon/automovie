import { assertHumanRestContacts } from "../../internal/assertHumanRestContacts";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A rest holds each palm on the other arm as the other arm moves.
 *
 * Scenarios:
 *
 * 1. With both arms crossed, each palm stays within 15 mm of the other upper arm's
 *    surface as displayed (the point of its shoulder-to-elbow axis nearest the
 *    palm, moved the measured upper-arm radius toward it) at `placed` and
 *    halfway through a 1 s hold, and the forearms' colliders lie no deeper in
 *    each other than the tangle audit's 10 mm skin at every 30th of a second of
 *    the hold.
 * 2. A right palm under the left elbow stays within 15 mm of its site at the same
 *    times, while the left fist stays on the chin.
 */
export async function test_motions_everyday_rest_coupled(): Promise<void> {
  assertHumanRestContacts(await humanFixtureBody("m-average"), [
    ["crossed", "crossed"],
    ["chinRest", "elbowSupport"],
  ]);
}
