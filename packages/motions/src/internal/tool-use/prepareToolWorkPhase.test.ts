import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareToolWorkPhase } from "./prepareToolWorkPhase";

describe("prepareToolWorkPhase", () => {
  const phase: (t: number) => number = prepareToolWorkPhase(1, 3, 0.5, 0.25);

  test("holds the entry phase before the window and from its end on", () => {
    assert.equal(phase(0), 0.25);
    assert.equal(phase(3), 0.25);
    assert.equal(phase(4), 0.25);
  });

  test("cycles from the entry phase once per period inside the window", () => {
    assert.equal(phase(1), 0.25);
    assert.equal(phase(1.25), 0.75);
    // Wraps past one: (0.375 / 0.5 + 0.25) % 1 = 0.
    assert.equal(phase(1.375), 0);
    assert.equal(phase(1.5), 0.25);
  });
});
