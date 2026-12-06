import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanRangeShareOf } from "./humanRangeShareOf";

describe("humanRangeShareOf", () => {
  test("scales a level's share linearly within [0.5, 1.5] of it", () => {
    const base: number = humanRangeShareOf({ type: "level", level: "light" });
    for (const scale of [0.5, 0.8, 1, 1.5])
      assert.equal(humanRangeShareOf({ type: "scaled", level: "light", scale }), base * scale);
  });

  test("names the neighbouring level for a scale beyond [0.5, 1.5], and explicit degrees past the ends", () => {
    assert.throws(() => humanRangeShareOf({ type: "scaled", level: "half", scale: 1.6 }), /use the level deep/);
    assert.throws(() => humanRangeShareOf({ type: "scaled", level: "half", scale: 0.4 }), /use the level light/);
    assert.throws(() => humanRangeShareOf({ type: "scaled", level: "slight", scale: 0.4 }), /state explicit degrees/);
  });

  test("refuses a scaled share above the whole range", () => {
    assert.throws(() => humanRangeShareOf({ type: "scaled", level: "full", scale: 1.2 }), /exceeds the whole range/);
  });
});
