import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";

import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import { DrawingContextDouble } from "../test/viewer/DrawingContextDouble";
import type { IInspectorCell } from "./IInspectorCell";
import type { IInspectorLive } from "./IInspectorLive";
import { followInspectorSize } from "./followInspectorSize";
import { nameInspectorPictures } from "./nameInspectorPictures";
import { readInspectorAddress } from "./readInspectorAddress";

describe("followInspectorSize", (): void => {
  const one: IAutoMovieCapturePlanRequest = readInspectorAddress("");

  /** A mount whose renderer records each resize call in `calls`. */
  interface IMount extends Pick<
    IInspectorLive,
    "cells" | "asked" | "missing" | "sheet" | "page"
  > {
    instance: { width: number; height: number };
    renderer: Pick<IAutoMovieViewerInspectorSceneHost.IRenderer, "setPixelRatio" | "setSize">;
    compositor: { getContext(): WebGL2RenderingContext } | null;
    size: IAutoMovieViewerInspectorSceneHost.ISize | undefined;
    drawing: AutoMovieViewerDisplay.IDrawingSize | undefined;
    raster: IInspectorLive["raster"];
    dirty: boolean;
  }

  function mount(
    calls: string[],
    size: IAutoMovieViewerInspectorSceneHost.ISize | undefined,
  ): IMount {
    return {
      renderer: {
        setPixelRatio: (ratio: number): void => {
          calls.push(`ratio ${ratio}`);
        },
        setSize: (width: number, height: number, updateStyle?: boolean): void => {
          calls.push(`size ${width}x${height} ${updateStyle}`);
        },
      },
      compositor: null,
      size,
      drawing: undefined,
      raster: undefined,
      dirty: false,
      cells: [],
      asked: nameInspectorPictures(one),
      missing: 0,
      sheet: undefined,
      page: { open: (): void => {}, place: (): void => {} },
      instance: { width: 1920, height: 1080 },
    };
  }

  test("resizes the drawing buffer, not the layout, to a new size and marks a redraw", (): void => {
    const calls: string[] = [];
    const now: IMount = mount(calls, undefined);
    const size: IAutoMovieViewerInspectorSceneHost.ISize = { width: 640, height: 360, pixelRatio: 2 };
    assert.equal(followInspectorSize(now, size, one), true);
    assert.deepEqual(calls, ["ratio 2", "size 640x360 false"]);
    assert.deepEqual(now.sheet, now.drawing?.device);
    assert.equal(now.cells.length, 1);
    assert.equal(now.size, size);
    assert.deepEqual(now.drawing?.device, { width: 1280, height: 720 });
    assert.deepEqual(now.raster, { asked: 1, side: 1, width: 1280, height: 720 });
    assert.equal(now.dirty, true);
  });

  test("gives each view and pass of a request a picture of its own on one sheet", (): void => {
    const calls: string[] = [];
    const now: IMount = mount(calls, undefined);
    const size: IAutoMovieViewerInspectorSceneHost.ISize = {
      ...{ width: 640, height: 360, pixelRatio: 2, caption: 20 },
    };
    const six: IAutoMovieCapturePlanRequest = readInspectorAddress(
      "views=front;left;top&passes=beauty,depth",
    );
    assert.equal(followInspectorSize(now, size, one), true);
    const { transition }: IInspectorCell = now.cells[0]!;
    calls.length = 0;
    now.dirty = false;
    assert.equal(followInspectorSize(now, size, six), true);
    assert.equal(now.dirty, true);
    assert.equal(transition.disposed, true);
    // Three rows leave 358 / 3 - 20 = 99.3 px, so a picture is 176 x 99.
    assert.deepEqual(calls, ["ratio 2", "size 176x99 false"]);
    assert.deepEqual(now.sheet, { width: 1280, height: 720 });
    assert.deepEqual(
      now.cells.map(({ view, order, pass }): string => `${order} ${view} ${pass}`),
      [
        ...["0 front beauty", "0 front depth", "1 left beauty"],
        ...["1 left depth", "2 top beauty", "2 top depth"],
      ],
    );
    for (const { left, corner } of now.cells)
      assert.equal(corner.x, Math.round(left * 2));
    assert.equal(now.missing, 0);

    // The renderer's own canvas shows one picture.
    const bare: IMount = { ...mount([], undefined), page: null };
    assert.equal(followInspectorSize(bare, size, six), true);
    assert.equal(bare.cells.length, 1);
    assert.equal(bare.missing, 5);
  });

  test("keeps the buffer the browser gave, not the one asked for", (): void => {
    const context: DrawingContextDouble = new DrawingContextDouble(
      [16_384, 16_384, 16_384, 16_384],
      8_192,
    );
    let ratio: number = 1;
    const now: IMount = {
      ...mount([], undefined),
      renderer: {
        setPixelRatio: (next: number): void => {
          ratio = next;
        },
        setSize: (width: number, height: number): void =>
          context.set(width, height, ratio),
      },
      compositor: {
        getContext: (): WebGL2RenderingContext =>
          context as unknown as WebGL2RenderingContext,
      },
    };
    followInspectorSize(
      now,
      { width: 16_384, height: 4_096, pixelRatio: 1 },
      one,
    );
    assert.deepEqual(now.drawing?.device, { width: 8_192, height: 2_048 });
    assert.deepEqual(now.drawing?.wanted, { width: 16_384, height: 4_096 });
  });

  test("leaves an unchanged size alone and resizes when any one side or the ratio changes", (): void => {
    const cases: [IAutoMovieViewerInspectorSceneHost.ISize, boolean][] = [
      [{ width: 640, height: 360, pixelRatio: 1 }, false],
      [{ width: 641, height: 360, pixelRatio: 1 }, true],
      [{ width: 640, height: 361, pixelRatio: 1 }, true],
      [{ width: 640, height: 360, pixelRatio: 1.5 }, true],
    ];
    for (const [next, resized] of cases) {
      const calls: string[] = [];
      const now: IMount = mount(calls, { width: 640, height: 360, pixelRatio: 1 });
      assert.equal(followInspectorSize(now, next, one), true);
      assert.equal(calls.length > 0, resized);
      assert.equal(now.dirty, resized);
    }
  });

  test("draws on no area of a zero or negative side and keeps the last size", (): void => {
    for (const next of [
      { width: 0, height: 360, pixelRatio: 1 },
      { width: 640, height: -1, pixelRatio: 1 },
    ]) {
      const calls: string[] = [];
      const kept: IAutoMovieViewerInspectorSceneHost.ISize = { width: 320, height: 180, pixelRatio: 1 };
      const now: IMount = mount(calls, kept);
      assert.equal(followInspectorSize(now, next, one), false);
      assert.deepEqual(calls, []);
      assert.equal(now.size, kept);
      assert.equal(now.dirty, false);
    }
  });

  test("refuses a pixel ratio that scales nothing", (): void => {
    const calls: string[] = [];
    assert.throws(
      () =>
        followInspectorSize(
          mount(calls, undefined),
          { width: 640, height: 360, pixelRatio: 0 },
          one,
        ),
      /pixel ratio .* got 0\./u,
    );
    assert.deepEqual(calls, []);
  });
});
