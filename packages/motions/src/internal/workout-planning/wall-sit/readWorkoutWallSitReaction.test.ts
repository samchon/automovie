import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readWorkoutWallSitReaction } from "./readWorkoutWallSitReaction";

describe("readWorkoutWallSitReaction", () => {
  test("balances floor pressure and body weight about the wall contact", (): void => {
    assert.equal(readWorkoutWallSitReaction(0.5, 0.25, 1), 0.25);
    assert.equal(readWorkoutWallSitReaction(0.25, 0.5, 0.5), -0.5);
  });

  test("marks a contact at the floor as unable to supply a normal moment", (): void => {
    assert.equal(readWorkoutWallSitReaction(0.5, 0.25, 0), Infinity);
    assert.equal(readWorkoutWallSitReaction(0.5, 0.25, -0.125), Infinity);
  });
});
