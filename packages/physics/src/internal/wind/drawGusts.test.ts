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

  it("shares the variance between the waves as the spectrum of Kaimal does between their bands", () => {
    const intensity: number = 0.3;
    const waves = drawGusts({ intensity, seed: "breeze" });
    // The integral of (1 + 6 f)^(-5/3) between two bounds is a quarter of the fall of this power.
    const above = (f: number): number => (1 + 6 * f) ** (-2 / 3);
    const bound = (band: number): number => 4096 ** (band / 16) / 64;
    const whole: number = above(1 / 64) - above(64);
    assert.equal(waves.length, 16);
    for (const [band, { amplitude, number }] of waves.entries()) {
      const share: number = (above(bound(band)) - above(bound(band + 1))) / whole;
      const drawn: number = (amplitude * amplitude) / 2 / (intensity * intensity);
      assert.ok(Math.abs(drawn / share - 1) < 1e-8, `band ${band}: ${drawn} is not ${share}`);
      assert.ok(Math.abs(number / (2 * Math.PI * Math.sqrt(bound(band) * bound(band + 1))) - 1) < 1e-12);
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
