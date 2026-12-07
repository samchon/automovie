import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readHumanVariationStyle } from "./readHumanVariationStyle";

describe("readHumanVariationStyle", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});

  test("draws one truncated-normal style in [-2, 2] per key, the same at every read", () => {
    const first = readHumanVariationStyle(context, "gait.swing");
    assert.ok(Math.abs(first) <= 2);
    assert.equal(readHumanVariationStyle(context, "gait.swing"), first);
    assert.notEqual(readHumanVariationStyle(context, "gait.lift"), first);
  });

  test("draws from the style seed when the take gives one", () => {
    const seeded = { ...context, styleSeed: "style-a" };
    const first = readHumanVariationStyle(seeded, "gait.swing");
    assert.equal(readHumanVariationStyle(seeded, "gait.swing"), first);
    assert.equal(
      readHumanVariationStyle({ ...context, styleSeed: "style-a" }, "gait.swing"),
      first,
    );
    assert.notEqual(
      readHumanVariationStyle({ ...context, styleSeed: "style-b" }, "gait.swing"),
      first,
    );
  });
});
