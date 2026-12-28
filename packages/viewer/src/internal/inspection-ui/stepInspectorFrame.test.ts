import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stepInspectorFrame } from "./stepInspectorFrame";

describe("stepInspectorFrame", (): void => {
  test("delegates neighbouring boundary stepping to the compiler frame clock across rates and origins", (): void => {
    const ntsc24 = { rate: { numerator: 24000, denominator: 1001 }, origin: 0 };
    assert.equal(stepInspectorFrame(ntsc24, 0.375, -1), 8008 / 24000);
    assert.equal(stepInspectorFrame(ntsc24, 0.375, 1), 9009 / 24000);
    assert.equal(stepInspectorFrame(ntsc24, 9009 / 24000, -1), 8008 / 24000);
    assert.equal(stepInspectorFrame(ntsc24, 9009 / 24000, 1), 10010 / 24000);

    const pal = { rate: { numerator: 25, denominator: 1 }, origin: 2.5 };
    assert.equal(stepInspectorFrame(pal, 2.5, -1), 2.5);
    assert.equal(stepInspectorFrame(pal, 2.5, 1), 2.54);
    // Before origin, stepping forward lands on the first grid boundary (origin) rather than skipping it.
    assert.equal(stepInspectorFrame(pal, 1.0, 1), 2.5);
    assert.equal(stepInspectorFrame(pal, 1.0, -1), 2.5);
  });
});
