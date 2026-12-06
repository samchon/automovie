import type {
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareSprintStart } from "./prepareSprintStart";

test("prepares the sprint set with four load-bearing contacts through the gun", async () => {
  const body = await humanFixtureBody("m-average");
  const prepared: IAutoMovieMotionHumanPrepared = prepareSprintStart(
    motionActionContext<IAutoMovieMotionHumanAthletics.IParams>(body, {
      hold: 0.7,
    }),
  );
  assert.equal(prepared.family, "athletics");
  const set = prepared.events.find((event) => event.name === "set");
  const gun = prepared.events.find((event) => event.name === "gun");
  assert.equal(set?.time, 1.5);
  assert.equal(gun?.time, 2.2);
  assert.ok(Math.abs(prepared.end - 2.201) < 1e-12);
  assert.deepEqual(
    prepared.contacts.map((contact) => contact.part),
    ["leftFoot", "rightFoot", "leftHand", "rightHand"],
  );
  for (const contact of prepared.contacts) {
    assert.equal(contact.kind, "plant");
    assert.equal(contact.support.kind, "ground");
    assert.ok(Math.abs(contact.start * prepared.end - 1.5) < 1e-12);
    assert.equal(contact.end, 1);
  }
});

test("refuses invalid set and drive durations before trying to read blocks", async () => {
  const body = await humanFixtureBody("m-average");
  for (const [params, axis] of [
    [{ hold: -0.01, drive: 0, on: "unplaced" }, "hold"],
    [{ hold: 0, drive: 0, on: "unplaced" }, "drive"],
  ] as const)
    assert.throws(
      () =>
        prepareSprintStart(
          motionActionContext<IAutoMovieMotionHumanAthletics.IParams>(
            body,
            params,
          ),
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === axis,
    );
});
