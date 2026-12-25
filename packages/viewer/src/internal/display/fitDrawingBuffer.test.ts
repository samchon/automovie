import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { DrawingContextDouble } from "../test/viewer/DrawingContextDouble";
import { fitDrawingBuffer } from "./fitDrawingBuffer";

describe("fitDrawingBuffer", (): void => {
  test("draws within the smallest of the device's limits", (): void => {
    for (const limits of [
      [4_096, 16_384, 16_384, 16_384],
      [16_384, 4_096, 16_384, 16_384],
      [16_384, 16_384, 4_096, 16_384],
      [16_384, 16_384, 16_384, 4_096],
    ] as const) {
      const context: DrawingContextDouble = new DrawingContextDouble(limits, Infinity);
      const size = fitDrawingBuffer(
        { width: 8_192, height: 1_024, pixelRatio: 1 },
        context,
        context.set,
      )!;
      assert.deepEqual(size.device, { width: 4_096, height: 512 });
      assert.deepEqual(context.buffer, [4_096, 512]);
    }
  });

  test("sizes again to the smaller buffer the browser gives", (): void => {
    const context: DrawingContextDouble = new DrawingContextDouble(
      [16_384, 16_384, 16_384, 16_384],
      8_192,
    );
    const size = fitDrawingBuffer(
      { width: 16_384, height: 4_096, pixelRatio: 1 },
      context,
      context.set,
    )!;
    assert.deepEqual(size.device, { width: 8_192, height: 2_048 });
    assert.deepEqual(size.wanted, { width: 16_384, height: 4_096 });
    assert.deepEqual(context.buffer, [8_192, 2_048]);
  });

  test("leaves the buffer alone without an area or a live context", (): void => {
    const lost: DrawingContextDouble = new DrawingContextDouble(null, Infinity);
    assert.equal(
      fitDrawingBuffer({ width: 300, height: 200, pixelRatio: 1 }, lost, lost.set),
      null,
    );
    assert.equal(
      fitDrawingBuffer({ width: 0, height: 200, pixelRatio: 1 }, null, lost.set),
      null,
    );
    assert.deepEqual(lost.buffer, [0, 0]);
  });

  test("stops cleanly when the context reports non-finite limits or buffer dimensions", (): void => {
    const nonFiniteLimit: DrawingContextDouble = new DrawingContextDouble(
      [Number.NaN, 16_384, 16_384, 16_384],
      Infinity,
    );
    assert.equal(
      fitDrawingBuffer(
        { width: 300, height: 200, pixelRatio: 1 },
        nonFiniteLimit,
        nonFiniteLimit.set,
      ),
      null,
    );
    const nonFiniteBuffer = {
      MAX_TEXTURE_SIZE: 1,
      MAX_RENDERBUFFER_SIZE: 2,
      MAX_VIEWPORT_DIMS: 3,
      drawingBufferWidth: Number.NaN,
      drawingBufferHeight: Number.NaN,
      getParameter: (parameter: number): unknown =>
        parameter === 3 ? [4_096, 4_096] : 4_096,
    };
    assert.equal(
      fitDrawingBuffer(
        { width: 300, height: 200, pixelRatio: 1 },
        nonFiniteBuffer,
        (): void => undefined,
      ),
      null,
    );
  });
});
