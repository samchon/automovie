import assert from "node:assert/strict";
import { test } from "vitest";

import { DrawingContextDouble } from "../test/viewer/DrawingContextDouble";
import type { IInspectorLive } from "./IInspectorLive";
import { sizeInspectorRaster } from "./sizeInspectorRaster";

type IMount = Parameters<typeof sizeInspectorRaster>[0];

/** A mount of a 640 by 360 area whose browser gives buffers up to `given`. */
function mount(given: number, pixelRatio: number = 1): IMount & { sizes: string[] } {
  const context: DrawingContextDouble = new DrawingContextDouble(
    [8_192, 8_192, 8_192, 8_192],
    given,
  );
  const sizes: string[] = [];
  let ratio: number = 1;
  const drawing: IInspectorLive["drawing"] = {
    css: { width: 640, height: 360 },
    pixelRatio,
    device: {
      width: Math.floor(640 * pixelRatio),
      height: Math.floor(360 * pixelRatio),
    },
    wanted: null,
  };
  return {
    sizes,
    drawing,
    raster: { asked: 1, side: 1, ...drawing.device },
    renderer: {
      setPixelRatio: (next: number): void => {
        ratio = next;
      },
      setSize: (width: number, height: number): void => {
        context.set(width, height, ratio);
        sizes.push(context.buffer.join("x"));
      },
    },
    compositor: {
      getContext: (): WebGL2RenderingContext =>
        context as unknown as WebGL2RenderingContext,
    },
  };
}

test("bounds the search for the largest whole side when the browser gives less", (): void => {
  for (const asked of [8, 16]) {
    const now = mount(4 * 640);
    sizeInspectorRaster(now, asked);
    assert.deepEqual(now.raster, { asked, side: 4, width: 2560, height: 1440 });
    assert.ok(now.sizes.length <= 2 + Math.ceil(Math.log2(asked)), now.sizes.join(", "));
    assert.equal(now.sizes.at(-1), "2560x1440");
    const count = now.sizes.length;
    sizeInspectorRaster(now, asked);
    assert.equal(now.sizes.length, count);
  }
});

test("refuses a side that cannot decrease by one without touching the renderer", (): void => {
  const now = mount(4 * 640);
  let calls = 0;
  const renderer = {
    ...now.renderer,
    setSize(): void {
      if (++calls > 8) throw new Error("The side failed to decrease.");
    },
  };
  assert.throws(() => sizeInspectorRaster({ ...now, renderer }, 18_014_398_509_481_984), RangeError);
  assert.equal(calls, 0);
});

test("invalidates the old raster when the browser cannot draw a single pixel", (): void => {
  const empty = mount(0);
  assert.throws(() => sizeInspectorRaster(empty, 8), /drawing buffer/u);
  assert.equal(empty.raster, undefined);
  const plain = { ...mount(10), compositor: null };
  sizeInspectorRaster(plain, 2);
  assert.deepEqual(plain.raster, { asked: 2, side: 2, width: 1280, height: 720 });
});

test("draws with the pixels asked for and goes back to one a side", (): void => {
  const now = mount(8_192);
  sizeInspectorRaster(now, 2);
  assert.deepEqual(now.raster, { asked: 2, side: 2, width: 1280, height: 720 });
  sizeInspectorRaster(now, 2);
  sizeInspectorRaster(now, 1);
  assert.deepEqual(now.raster, { asked: 1, side: 1, width: 640, height: 360 });
  assert.deepEqual(now.sizes, ["1280x720", "640x360"]);
});

test("takes the most pixels a side that are given whole", (): void => {
  const now = mount(1_920);
  sizeInspectorRaster(now, 4);
  assert.deepEqual(now.raster, { asked: 4, side: 3, width: 1920, height: 1080 });
  const poor = mount(1_000);
  sizeInspectorRaster(poor, 2);
  assert.deepEqual(poor.raster, { asked: 2, side: 1, width: 640, height: 360 });
});

test("holds every pixel of the picture at a pixel ratio that is no whole number", (): void => {
  for (const pixelRatio of [1.1, 1.25, 1.5, 1.75, 2.625])
    for (const side of [2, 3]) {
      const now = mount(8_192, pixelRatio);
      sizeInspectorRaster(now, side);
      const { device } = now.drawing!;
      for (const [drawn, shown] of [
        [now.raster!.width, device.width],
        [now.raster!.height, device.height],
      ] as const) {
        assert.ok(drawn >= shown * side, `${pixelRatio} ${side}`);
        assert.ok(drawn < (shown + 1) * side, `${pixelRatio} ${side}`);
      }
    }
});
