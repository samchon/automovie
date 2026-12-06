import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { stageCatchHands } from "./stageCatchHands";

const PARAMS = { partner: "pat", ball: "ball" };

describe("stageCatchHands", () => {
  test("catches with the named hand, or the right, when one hand catches", () => {
    assert.deepEqual(stageCatchHands({ ...PARAMS, hands: "one", hand: "left" }), ["left"]);
    assert.deepEqual(stageCatchHands({ ...PARAMS, hands: "one" }), ["right"]);
  });

  test("catches with both hands otherwise, whatever hand is named", () => {
    assert.deepEqual(stageCatchHands({ ...PARAMS, hands: "two", hand: "left" }), ["left", "right"]);
    assert.deepEqual(stageCatchHands(PARAMS), ["left", "right"]);
  });
});
