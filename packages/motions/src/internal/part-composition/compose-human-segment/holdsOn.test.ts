import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { HANDOFF } from "./HANDOFF";
import { holdsOn } from "./holdsOn";

describe("holdsOn", () => {
  test("holds a prop on past the end of the hand that keeps it", () => {
    const holds = [{ side: "left" as const, start: 1, end: 5 }];
    assert.equal(holdsOn(holds, 2, "left"), true);
    assert.equal(holdsOn(holds, 2, "right"), false);
  });

  test("needs the hold begun by the end, within the handoff", () => {
    assert.equal(holdsOn([{ side: "left", start: 2 + HANDOFF, end: 5 }], 2, "left"), true);
    assert.equal(holdsOn([{ side: "left", start: 2 + 2 * HANDOFF, end: 5 }], 2, "left"), false);
  });

  test("needs the hold to last beyond the handoff after the end", () => {
    assert.equal(holdsOn([{ side: "right", start: 0, end: 2 + HANDOFF }], 2, "right"), false);
    assert.equal(holdsOn([{ side: "right", start: 0, end: 2 + 2 * HANDOFF }], 2, "right"), true);
  });
});
