import { assert, describe, it } from "../../../../../../test/src/support/unit";
import { prepareHumanRideGripTiming } from "./prepareHumanRideGripTiming";

describe("riding grip timing", () => {
  it("keeps the whole grip during the middle of the overlay", () => {
    const grip = prepareHumanRideGripTiming(2, 10);
    assert.equal(grip.on, 0.2);
    assert.equal(grip.off, 0.8);
    assert.deepEqual([2, 5, 8].map(grip.closure), [1, 1, 1]);
  });

  it("releases the fingers in the reverse of their closing motion", () => {
    const { closure } = prepareHumanRideGripTiming(2, 10);
    assert.deepEqual(
      [0, 0.5, 1, 9, 9.5, 10].map(closure),
      [0, 0.103515625, 0.5, 0.5, 0.103515625, 0],
    );
  });
});
