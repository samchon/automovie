import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
    assert.deepEqual(
      prepareHumanStrokeTraceTimed(context)(closed).timed,
      humanTracePathTime(closed, limit, touch.value),
    );
  });

  test("cites the trace limits' defaults and then the contact touch's", () => {
    const { uses } = humanTraceLimits(context);
    const touch = readHumanNumericDefault(context, "contact.touch");
    assert.deepEqual(prepareHumanStrokeTraceTimed(context)(closed).uses, [...uses, touch.use]);
  });
});
