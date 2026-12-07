import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareReadHumanCarrier } from "./prepareReadHumanCarrier";

describe("prepareReadHumanCarrier", () => {
  test("holds the entry posture at every second when nothing carries the action", async () => {
    const context = motionActionContext(await humanFixtureBody("m-average"), {});
    const read = prepareReadHumanCarrier(context);
    assert.equal(read(0), context.entry.posture);
    assert.equal(read(3.25), context.entry.posture);
  });
});
