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
