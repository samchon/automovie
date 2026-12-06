import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_VARIATION_DRAW_NORMAL } from "./HUMAN_VARIATION_DRAW_NORMAL";
import { prepareHumanVariationInstance } from "./prepareHumanVariationInstance";

describe("prepareHumanVariationInstance", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});

  test("draws the first normal of the stream named by its key and repeat", () => {
    const draw = prepareHumanVariationInstance(context, "reach.hand");
    assert.equal(
      draw(3),
      HUMAN_VARIATION_DRAW_NORMAL({
        random: context.random("variation/reach.hand/3"),
        index: 0,
      })[0],
    );
  });

  test("draws the same value for a repeat at every read, and others apart", () => {
    const draw = prepareHumanVariationInstance(context, "reach.hand");
    assert.equal(draw(0), draw(0));
    assert.notEqual(draw(0), draw(1));
    assert.notEqual(draw(0), prepareHumanVariationInstance(context, "reach.foot")(0));
  });
});
