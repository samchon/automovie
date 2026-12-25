import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { describe, it } from "vitest";

import { drawGusts } from "./drawGusts";

describe("drawGusts", () => {
  it("gives the waves together the stated deviation, whatever the seed", () => {
    for (const [intensity, seed] of [[0.1, "breeze"], [0.4, "storm"]] as const) {
      // A wave of amplitude a has the variance a²/2.
      const variance = drawGusts({ intensity, seed }).reduce(
        (sum, { amplitude }) => sum + (amplitude * amplitude) / 2,
        0,
      );
      assert.ok(nclose(Math.sqrt(variance), intensity, 1e-12));
    }
  });

  it("draws the same waves from the same seed and none that move at no intensity", () => {
    const gusts = { intensity: 0.2, seed: "breeze" };
    assert.deepEqual(drawGusts(gusts), drawGusts({ ...gusts }));
    assert.notDeepEqual(drawGusts(gusts), drawGusts({ ...gusts, seed: "storm" }));
    for (const { amplitude } of drawGusts({ ...gusts, intensity: 0 }))
      assert.equal(amplitude, 0);
  });
});
