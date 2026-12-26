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

  test("gives the device a whole pixel only where the page's scale fills it", (): void => {
    const sizes: readonly (readonly [side: number, pixelRatio: number, device: number])[] = [
      [800, 1.25, 1_000],
      [801, 1.25, 1_001], // 1001.25
      [803, 1.25, 1_003], // 1003.75
      [799, 1.1, 878], // 878.9
      [1_001, 0.9, 900], // 900.9
      [1, 1.99, 1],
      [2, 0.5, 1],
    ];
    for (const [side, pixelRatio, device] of sizes)
      assert.deepEqual(
        planDrawingSize({ width: side, height: side, pixelRatio }, 4_096)?.device,
        { width: device, height: device },
        `${side} at ${pixelRatio}`,
      );
    // 1000 x 333 within 300 is 300 x 99.9.
    assert.deepEqual(
      planDrawingSize({ width: 1_000, height: 333, pixelRatio: 1 }, 300)?.device,
      { width: 300, height: 99 },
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
    ] as const)
      assert.equal(planDrawingSize({ width, height, pixelRatio }, 4_096), null);
    for (const limit of [0, -1])
      assert.equal(
        planDrawingSize({ width: 300, height: 300, pixelRatio: 1 }, limit),
        null,
      );
  });

  test("refuses a ratio that scales nothing, with its value", (): void => {
    for (const pixelRatio of [0, -1])
      assert.throws(
        () => planDrawingSize({ width: 300, height: 300, pixelRatio }, 4_096),
        new RegExp(`got ${pixelRatio}\\.`, "u"),
      );
  });
});
