import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_VARIATION_MECHANISMS } from "./HUMAN_VARIATION_MECHANISMS";
import { prepareHumanVariationDraw } from "./prepareHumanVariationDraw";
import { prepareHumanVariationInstance } from "./prepareHumanVariationInstance";
import { readHumanVariationStyle } from "./readHumanVariationStyle";

describe("prepareHumanVariationDraw", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const range = HUMAN_VARIATION_MECHANISMS.anticipation;
  const instance = prepareHumanVariationInstance(context, range.key);
  const own: number = readHumanVariationStyle(context, range.key);

  test("draws each repeat afresh for a range with no style share", () => {
    const draw = prepareHumanVariationDraw(context, { ...range, style: 0 });
    for (const repeat of [0, 1, 7]) assert.equal(draw(repeat), instance(repeat));
  });

  test("draws the performer's own style at every repeat for a whole style share", () => {
    const draw = prepareHumanVariationDraw(context, { ...range, style: 1 });
    for (const repeat of [0, 1, 7]) assert.equal(draw(repeat), own);
  });

  test("mixes style and repeat by the square roots of their shares", () => {
    const draw = prepareHumanVariationDraw(context, { ...range, style: 0.25 });
    for (const repeat of [0, 3])
      assert.ok(
        Math.abs(draw(repeat) - (0.5 * own + Math.sqrt(0.75) * instance(repeat))) <
          1e-15,
      );
  });

  test("draws repeats under a key of its own, its style under the range's", () => {
    const keyed = prepareHumanVariationInstance(context, "other");
    const draw = prepareHumanVariationDraw(context, { ...range, style: 0 }, "other");
    assert.equal(draw(2), keyed(2));
    assert.equal(
      prepareHumanVariationDraw(context, { ...range, style: 1 }, "other")(2),
      own,
    );
  });
});
