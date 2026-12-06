import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { worldRootPhaseOf } from "./worldRootPhaseOf";

describe("worldRootPhaseOf", (): void => {
  test("places a second within its interval", (): void => {
    assert.equal(worldRootPhaseOf({ from: 1, to: 3 }, 1), 0);
    assert.equal(worldRootPhaseOf({ from: 1, to: 3 }, 2), 0.5);
    assert.equal(worldRootPhaseOf({ from: 1, to: 3 }, 3), 1);
  });

  test("runs outside the unit range beyond the interval", (): void => {
    assert.equal(worldRootPhaseOf({ from: 2, to: 4 }, 1), -0.5);
    assert.equal(worldRootPhaseOf({ from: 2, to: 4 }, 5), 1.5);
  });
});
