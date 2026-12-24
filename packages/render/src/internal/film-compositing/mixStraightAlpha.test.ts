import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { mixStraightAlpha } from "./mixStraightAlpha";

describe("mixStraightAlpha", (): void => {
  test("mixes associated colour, so a transparent source adds no colour", (): void => {
    // Half of opaque red over half of a fully transparent green keeps pure red.
    assert.deepEqual(
      mixStraightAlpha([255, 0, 0, 255], [0, 255, 0, 0], 0.5),
      [255, 0, 0, 128],
    );
  });

  test("mixes the light of two opaque sources", (): void => {
    // Half the light of white is 1.055 * 0.5 ^ (1 / 2.4) - 0.055 = 0.7354.
    assert.deepEqual(
      mixStraightAlpha([255, 100, 0, 255], [0, 100, 255, 255], 0.5),
      [188, 100, 188, 255],
    );
  });

  test("fades toward transparent black without a second source", (): void => {
    assert.deepEqual(mixStraightAlpha([80, 160, 240, 255], null, 0.75), [80, 160, 240, 64]);
  });

  test("gives transparent black when no source has coverage", (): void => {
    assert.deepEqual(mixStraightAlpha([10, 20, 30, 0], [40, 50, 60, 0], 0.5), [0, 0, 0, 0]);
  });

  test("refuses a weight outside 0 to 1", (): void => {
    assert.throws((): [number, number, number, number] => mixStraightAlpha([0, 0, 0, 255], null, 1.5), {
      message: "A mix weight of 1.5 is outside 0 to 1",
    });
  });
});
