import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FLOW_UNKNOWN } from "./FLOW_UNKNOWN";
import { colorForwardFlow } from "./colorForwardFlow";

describe("colorForwardFlow", (): void => {
  test("draws the wheel's hues by direction, white at rest and black where unknown", (): void => {
    // Right, down, still and unknown; the largest known motion is one pixel.
    const flow: Float32Array = new Float32Array([1, 0, 0, 1, 0, 0, FLOW_UNKNOWN, FLOW_UNKNOWN]);
    const { width, height, pixels } = colorForwardFlow(flow, 2, 2);
    assert.deepEqual([width, height], [2, 2]);
    // Right: atan2(-0, -1) is -pi, the wheel's first entry, pure red, at a
    // radius just under one.
    // Down: atan2(-1, 0) is -pi/2, halfway between entries 13 and 14 of the
    // red-to-yellow segment, (255, 221, 0) and (255, 238, 0); green 229.5 fades
    // by 1e-5 toward white and floors to 229.
    assert.deepEqual([...pixels], [
      255, 0, 0, 255,
      255, 229, 0, 255,
      255, 255, 255, 255,
      0, 0, 0, 255,
    ]);
  });

  test("normalizes by the largest known motion alone", (): void => {
    // Twice as far, the same direction draws the same colour.
    const near: Uint8ClampedArray = colorForwardFlow(new Float32Array([0, 1]), 1, 1).pixels;
    const far: Uint8ClampedArray = colorForwardFlow(
      new Float32Array([0, 2, FLOW_UNKNOWN, FLOW_UNKNOWN]), 2, 1,
    ).pixels;
    assert.deepEqual([...far.subarray(0, 4)], [...near]);
    // Half the largest motion keeps half of the hue's distance from white:
    // green 1 - 0.5 * 0.1 floors to 242.
    const half: Uint8ClampedArray = colorForwardFlow(new Float32Array([0, 1, 0, 2]), 2, 1).pixels;
    assert.deepEqual([...half.subarray(0, 4)], [255, 242, 127, 255]);
  });
});
