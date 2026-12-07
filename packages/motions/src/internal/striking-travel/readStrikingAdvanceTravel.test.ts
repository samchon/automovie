import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readStrikingAdvanceTravel } from "./readStrikingAdvanceTravel";

describe("readStrikingAdvanceTravel", () => {
  test("returns zero for none and scales step and lunge strictly linearly with stature", () => {
    const small = { body: { measure: { stature: 1.5 } } };
    const tall = { body: { measure: { stature: 2.0 } } };
    assert.equal(readStrikingAdvanceTravel(small, "none"), 0);
    assert.equal(readStrikingAdvanceTravel(tall, "none"), 0);

    const stepSmall = readStrikingAdvanceTravel(small, "step");
    const stepTall = readStrikingAdvanceTravel(tall, "step");
    const lungeSmall = readStrikingAdvanceTravel(small, "lunge");
    const lungeTall = readStrikingAdvanceTravel(tall, "lunge");

    assert.ok(stepSmall > 0 && lungeSmall > stepSmall);
    assert.ok(Math.abs(stepTall / stepSmall - 2.0 / 1.5) < 1e-12);
    assert.ok(Math.abs(lungeTall / lungeSmall - 2.0 / 1.5) < 1e-12);
  });
});
