import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWorkout,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { WORKOUT_LAW } from "./WORKOUT_LAW";

describe("planWorkout", () => {
  test("plans a registered arm-circle repetition with its named cues and two planted feet", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: IAutoMovieMotionHumanWorkout.IParams = {
      kind: "armCircles",
      count: 1,
    };
    const plan: IAutoMovieMotionHumanActionPlan = WORKOUT_LAW.plan(
      motionActionContext(body, params),
    );

    const front = plan.events.find((event) => event.name === "front1");
    const release = plan.events.find((event) => event.name === "release");
    assert.ok(front);
    assert.ok(release);
    assert.ok(Math.abs(front.time - 0.65) < 1e-12);
    assert.ok(Math.abs(release.time - 1.7) < 1e-12);
    assert.ok(Math.abs(plan.end - 2) < 1e-12);
    assert.deepEqual(
      plan.contacts.filter((contact) => contact.kind === "plant").map((contact) => contact.part),
      ["leftFoot", "rightFoot"],
    );
  });
});
