import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import { prepareSeatedPairDepth } from "./prepareSeatedPairDepth";

describe("prepareSeatedPairDepth", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry;
  const display = motionActionContext.prepareDisplay(body)(entry.posture);
  const place = prepareHumanCollidersPlaced(
    body,
    body.tangle.parts.map(({ bone }) => bone),
    () => undefined,
  );
  const placed = place(display.bones);

  test("returns zero when either bone is absent from the body's tangle model", () => {
    const missing = prepareSeatedPairDepth(body, "leftIndexDistal", "rightUpperLeg");
    assert.equal(missing(placed), 0);
  });

  test("is symmetric in its two bones and measures zero excess on a clear standing pair", () => {
    const ab = prepareSeatedPairDepth(body, "leftHand", "rightHand")(placed);
    const ba = prepareSeatedPairDepth(body, "rightHand", "leftHand")(placed);
    assert.ok(Math.abs(ab - ba) < 1e-12);
    assert.ok(ab <= 0);
  });
});
