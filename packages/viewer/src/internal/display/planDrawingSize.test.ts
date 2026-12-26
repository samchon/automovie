import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { planDrawingSize } from "./planDrawingSize";

describe("planDrawingSize", (): void => {
  test("rounds both sides down, whatever the page's scale", (): void => {
    assert.deepEqual(
      planDrawingSize({ width: 333, height: 250, pixelRatio: 1.5 }, Infinity),
      {
        css: { width: 333, height: 250 },
        pixelRatio: 1.5,
        device: { width: 499, height: 375 },
        wanted: null,
      },
    );
  });

  test("draws the whole picture with fewer pixels above the device's limit", (): void => {
    const size = planDrawingSize({ width: 40_000, height: 10_000, pixelRatio: 1 }, 16_384)!;
    assert.deepEqual(size.device, { width: 16_384, height: 4_096 });
    assert.deepEqual(size.wanted, { width: 40_000, height: 10_000 });
    assert.equal(
      planDrawingSize({ width: 8_192, height: 4_096, pixelRatio: 2 }, 16_384)!.wanted,
      null,
    );
  });

  test("never exceeds the limit at any scale", (): void => {
    for (const pixelRatio of [1, 1.1, 1.25, 1.5, 1.75, 2])
      for (let width: number = 300; width <= 340; ++width) {
        const { device } = planDrawingSize({ width, height: 200, pixelRatio }, 256)!;
        assert.ok(device.width <= 256 && device.width >= 255, `${width} at ${pixelRatio}`);
      }
  });

  test("has no size for an area without a pixel", (): void => {
    for (const [width, height, pixelRatio] of [
      [0, 300, 1],
      [300, 0, 1],
      [-1, 300, 1],
      [1, 1, 0.5],
      [Number.NaN, 300, 1],
      [300, Number.NaN, 1],
      [Infinity, 300, 1],
      [300, -Infinity, 1],
    ] as const)
      assert.equal(planDrawingSize({ width, height, pixelRatio }, 4_096), null);
    for (const limit of [0, -1, Number.NaN, -Infinity])
      assert.equal(
        planDrawingSize({ width: 300, height: 300, pixelRatio: 1 }, limit),
        null,
      );
  });

  test("refuses a ratio that scales nothing, with its value", (): void => {
    for (const pixelRatio of [0, -1, Infinity, -Infinity, Number.NaN])
      assert.throws(
        () => planDrawingSize({ width: 300, height: 300, pixelRatio }, 4_096),
        new RegExp(`got ${pixelRatio}\\.`, "u"),
      );
  });
});
