import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readHumanNumericDefault } from "../reach-placement/readHumanNumericDefault";
import { humanTraceLimits } from "../trace-placement/humanTraceLimits";
import { humanTracePathTime } from "../trace-timing/humanTracePathTime";
import { prepareHumanStrokeTraceTimed } from "./prepareHumanStrokeTraceTimed";

describe("prepareHumanStrokeTraceTimed", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const closed = [
    { x: 0, y: 1, z: 0.4 },
    { x: 0.1, y: 1, z: 0.4 },
    { x: 0.1, y: 1.1, z: 0.4 },
    { x: 0, y: 1, z: 0.4 },
  ];

  test("times the closed stroke within the trace limits, dwelling the contact touch", () => {
    const { limit } = humanTraceLimits(context);
    const touch = readHumanNumericDefault(context, "contact.touch");
    const actual = prepareHumanStrokeTraceTimed(context)(closed).timed;
    const expected = humanTracePathTime(closed, limit, touch.value);
    assert.equal(actual.end, expected.end);
    assert.deepEqual(actual.surfaces, expected.surfaces);
    for (const share of [0, 0.25, 0.5, 0.75, 1])
      assert.deepEqual(actual.at(share * actual.end), expected.at(share * expected.end));
  });

  test("cites the trace limits' defaults and then the contact touch's", () => {
    const { uses } = humanTraceLimits(context);
    const touch = readHumanNumericDefault(context, "contact.touch");
    assert.deepEqual(prepareHumanStrokeTraceTimed(context)(closed).uses, [...uses, touch.use]);
  });
});
