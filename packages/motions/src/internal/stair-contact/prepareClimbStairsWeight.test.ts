import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareClimbStairsWeight } from "./prepareClimbStairsWeight";

describe("prepareClimbStairsWeight", () => {
  test("shifts full weight to the stance foot during each swing and returns to 0.5 at both ends", () => {
    // Left swings [0.4, 0.8] (right bears 1), right swings [1.2, 1.6] (right bears 0), total 2.0 s.
    const load = prepareClimbStairsWeight(
      [
        { side: "left", level: 1, start: 0.4, end: 0.8 },
        { side: "right", level: 2, start: 1.2, end: 1.6 },
      ],
      2.0,
    );
    assert.ok(Math.abs(load(0) - 0.5) < 1e-12);
    assert.ok(Math.abs(load(0.2) - 0.75) < 1e-12);
    assert.ok(Math.abs(load(0.4) - 1) < 1e-12);
    assert.ok(Math.abs(load(0.6) - 1) < 1e-12);
    assert.ok(Math.abs(load(0.8) - 1) < 1e-12);
    assert.ok(Math.abs(load(1.0) - 0.5) < 1e-12);
    assert.ok(Math.abs(load(1.2) - 0) < 1e-12);
    assert.ok(Math.abs(load(1.5) - 0) < 1e-12);
    assert.ok(Math.abs(load(1.8) - 0.25) < 1e-12);
    assert.ok(Math.abs(load(2.0) - 0.5) < 1e-12);
  });
});
