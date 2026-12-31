import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";

import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import type { AutoMovieRenderDrawFilm } from "@automovie/render";
import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import { DrawingContextDouble } from "../test/viewer/DrawingContextDouble";
import type { IInspectorLive } from "./IInspectorLive";
import type { IInspectorStages } from "./IInspectorStages";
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
    stages: Pick<IInspectorStages, "film">;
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
      stages: { film: null },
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
    const released: number[] = [];
    let opened: number = 0;
    const now: IMount = {
      ...mount(calls, undefined),
      stages: {
        film: {
          open: (): AutoMovieRenderDrawFilm.IHeldBeauty => {
            const order: number = opened++;
            return {
              dispose: (): void => {
                released.push(order);
              },
            } as unknown as AutoMovieRenderDrawFilm.IHeldBeauty;
          },
          dispose: (): void => {},
        },
      },
    };
    const size: IAutoMovieViewerInspectorSceneHost.ISize = {
      ...{ width: 640, height: 360, pixelRatio: 2, caption: 20 },
    };
    const six: IAutoMovieCapturePlanRequest = readInspectorAddress(
      "views=front;left;top&passes=beauty,depth",
    );
    assert.equal(followInspectorSize(now, size, one), true);
    assert.deepEqual([opened, released], [1, []]);
    calls.length = 0;
    now.dirty = false;
    assert.equal(followInspectorSize(now, size, six), true);
    assert.equal(now.dirty, true);
    // Each picture holds layers of its own, and the replaced one's are released.
    assert.deepEqual([opened, released], [7, [0]]);
    assert.equal(new Set(now.cells.map(({ picture }) => picture.beauty)).size, 6);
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

  test("skips picture serialization when the same request object and size repeat", (): void => {
    const calls: string[] = [];
    const size: IAutoMovieViewerInspectorSceneHost.ISize = { width: 640, height: 360, pixelRatio: 1 };
    let viewReads: number = 0;
    const base: IAutoMovieCapturePlanRequest = readInspectorAddress("");
    const watched: IAutoMovieCapturePlanRequest = {
      ...base,
      get views(): string[] {
        ++viewReads;
        return base.views;
      },
    };
    const now: IMount = mount(calls, undefined);
    assert.equal(followInspectorSize(now, size, watched), true);
    const firstReads: number = viewReads;
    assert.ok(firstReads > 0);
    for (let i: number = 0; i < 10; ++i)
      assert.equal(followInspectorSize(now, size, watched), true);
    assert.equal(viewReads, firstReads);

    // Positive control: a new request object reads views again and lays out when pictures change.
    const changed: IAutoMovieCapturePlanRequest = readInspectorAddress("views=front;left");
    assert.equal(followInspectorSize(now, size, changed), true);
    assert.equal(now.cells.length, 2);
  });

  test("disposes every replaced picture even when one throws and preserves single and aggregate errors", (): void => {
    const threeViews: IAutoMovieCapturePlanRequest = readInspectorAddress(
      "views=front;left;top",
    );
    const size: IAutoMovieViewerInspectorSceneHost.ISize = {
      width: 640,
      height: 360,
      pixelRatio: 1,
    };

    // Single failure: cell 0 throws, cells 1 and 2 must still be disposed and cells cleared.
    const singleError: Error = new Error("beauty 0 dispose failed");
    const releasedSingle: number[] = [];
    let openedSingle: number = 0;
    const singleMount: IMount = {
      ...mount([], undefined),
      stages: {
        film: {
          open: (): AutoMovieRenderDrawFilm.IHeldBeauty => {
            const index: number = openedSingle++;
            return {
              dispose: (): void => {
                releasedSingle.push(index);
                if (index === 0) throw singleError;
              },
            } as unknown as AutoMovieRenderDrawFilm.IHeldBeauty;
          },
          dispose: (): void => {},
        },
      },
    };
    assert.equal(followInspectorSize(singleMount, size, threeViews), true);
    assert.equal(singleMount.cells.length, 3);
    assert.throws(
      (): boolean =>
        followInspectorSize(
          singleMount,
          { width: 800, height: 450, pixelRatio: 1 },
          threeViews,
        ),
      (error: unknown): boolean => error === singleError,
    );
    assert.deepEqual(releasedSingle, [0, 1, 2]);
    assert.equal(singleMount.cells.length, 0);
    // Retrying after the failed release builds replacement cells without double-disposing old ones.
    assert.equal(
      followInspectorSize(
        singleMount,
        { width: 800, height: 450, pixelRatio: 1 },
        threeViews,
      ),
      true,
    );
    assert.equal(singleMount.cells.length, 3);
    assert.deepEqual(releasedSingle, [0, 1, 2]);

    // Multiple failures: cells 0 and 2 throw, cell 1 still disposes, AggregateError preserves both.
    const firstError: Error = new Error("beauty 0 failed");
    const lastError: Error = new Error("beauty 2 failed");
    const releasedMulti: number[] = [];
    let openedMulti: number = 0;
    const multiMount: IMount = {
      ...mount([], undefined),
      stages: {
        film: {
          open: (): AutoMovieRenderDrawFilm.IHeldBeauty => {
            const index: number = openedMulti++;
            return {
              dispose: (): void => {
                releasedMulti.push(index);
                if (index === 0) throw firstError;
                if (index === 2) throw lastError;
              },
            } as unknown as AutoMovieRenderDrawFilm.IHeldBeauty;
          },
          dispose: (): void => {},
        },
      },
    };
    assert.equal(followInspectorSize(multiMount, size, threeViews), true);
    assert.throws(
      (): boolean =>
        followInspectorSize(
          multiMount,
          { width: 800, height: 450, pixelRatio: 1 },
          threeViews,
        ),
      (error: unknown): boolean =>
        error instanceof AggregateError &&
        error.errors.length === 2 &&
        error.errors[0] === firstError &&
        error.errors[1] === lastError,
    );
    assert.deepEqual(releasedMulti, [0, 1, 2]);
    assert.equal(multiMount.cells.length, 0);
  });

  test("disposes partially opened replacement pictures when stage opening throws mid-layout", (): void => {
    const threeViews: IAutoMovieCapturePlanRequest = readInspectorAddress(
      "views=front;left;top",
    );
    const size: IAutoMovieViewerInspectorSceneHost.ISize = {
      width: 640,
      height: 360,
      pixelRatio: 1,
    };
    const openError: Error = new Error("stage open failed");
    const released: number[] = [];
    let opened: number = 0;
    const now: IMount = {
      ...mount([], undefined),
      stages: {
        film: {
          open: (): AutoMovieRenderDrawFilm.IHeldBeauty => {
            const index: number = opened++;
            if (index === 2) throw openError;
            return {
              dispose: (): void => {
                released.push(index);
              },
            } as unknown as AutoMovieRenderDrawFilm.IHeldBeauty;
          },
          dispose: (): void => {},
        },
      },
    };
    assert.equal(followInspectorSize(now, size, one), true);
    assert.equal(now.cells.length, 1);
    assert.throws(
      (): boolean => followInspectorSize(now, size, threeViews),
      (error: unknown): boolean => error === openError,
    );
    // Old cell 0 and partially created new cell 1 were both disposed; no cells remain attached.
    assert.deepEqual(released, [0, 1]);
    assert.equal(now.cells.length, 0);

    // Reverting to original A (identical request object AND equivalent request object) rebuilds fresh cells.
    assert.equal(followInspectorSize(now, size, one), true);
    assert.equal(now.cells.length, 1);
    assert.equal(now.dirty, true);
    assert.deepEqual(released, [0, 1]);
  });

  test("rebuilds fresh cells when reverting A -> failing B -> A for identical and equivalent requests and preserves cleanup errors", (): void => {
    const reqA: IAutoMovieCapturePlanRequest = readInspectorAddress("");
    const reqAEquivalent: IAutoMovieCapturePlanRequest = readInspectorAddress("");
    const reqB: IAutoMovieCapturePlanRequest = readInspectorAddress(
      "views=front;left;top",
    );
    const sizeA: IAutoMovieViewerInspectorSceneHost.ISize = {
      width: 640,
      height: 360,
      pixelRatio: 1,
    };
    const sizeB: IAutoMovieViewerInspectorSceneHost.ISize = {
      width: 800,
      height: 450,
      pixelRatio: 1,
    };

    // Case 1: partial open failure + partial cleanup failure on B, then revert to identical A and equivalent A.
    for (const revertRequest of [reqA, reqAEquivalent]) {
      const openError: Error = new Error("open cell 2 failed");
      const cleanupError: Error = new Error("dispose partial cell 1 failed");
      const calls: string[] = [];
      const released: number[] = [];
      let opened: number = 0;
      let failOpenOnce: boolean = true;
      const now: IMount = {
        ...mount(calls, undefined),
        stages: {
          film: {
            open: (): AutoMovieRenderDrawFilm.IHeldBeauty => {
              const index: number = opened++;
              if (failOpenOnce && index === 2) {
                failOpenOnce = false;
                throw openError;
              }
              return {
                dispose: (): void => {
                  released.push(index);
                  if (index === 1) throw cleanupError;
                },
              } as unknown as AutoMovieRenderDrawFilm.IHeldBeauty;
            },
            dispose: (): void => {},
          },
        },
      };
      assert.equal(followInspectorSize(now, sizeA, reqA), true);
      assert.equal(now.cells.length, 1);
      assert.throws(
        (): boolean => followInspectorSize(now, sizeB, reqB),
        (error: unknown): boolean =>
          error instanceof AggregateError &&
          error.errors.length === 2 &&
          error.errors[0] === openError &&
          error.errors[1] === cleanupError,
      );
      assert.equal(now.cells.length, 0);
      assert.deepEqual(released, [0, 1]);

      // Reverting to A must NOT hit a stale cache with zero cells; it resizes back to A and opens a fresh cell.
      calls.length = 0;
      assert.equal(followInspectorSize(now, sizeA, revertRequest), true);
      assert.equal(now.cells.length, 1);
      assert.equal(now.dirty, true);
      assert.deepEqual(calls, ["ratio 1", "size 640x360 false"]);
      // Old cell 0 and failed partial cell 1 were each disposed exactly once.
      assert.deepEqual(released, [0, 1]);
    }

    // Case 2: old disposal throw on B, then revert to size A with identical or equivalent request.
    for (const revertRequest of [reqA, reqAEquivalent]) {
      const disposeError: Error = new Error("old beauty dispose failed");
      const calls: string[] = [];
      const released: number[] = [];
      let opened: number = 0;
      const now: IMount = {
        ...mount(calls, undefined),
        stages: {
          film: {
            open: (): AutoMovieRenderDrawFilm.IHeldBeauty => {
              const index: number = opened++;
              return {
                dispose: (): void => {
                  released.push(index);
                  if (index === 0) throw disposeError;
                },
              } as unknown as AutoMovieRenderDrawFilm.IHeldBeauty;
            },
            dispose: (): void => {},
          },
        },
      };
      assert.equal(followInspectorSize(now, sizeA, reqA), true);
      assert.equal(now.cells.length, 1);
      assert.throws(
        (): boolean => followInspectorSize(now, sizeB, reqA),
        (error: unknown): boolean => error === disposeError,
      );
      assert.equal(now.cells.length, 0);
      assert.deepEqual(released, [0]);

      calls.length = 0;
      assert.equal(followInspectorSize(now, sizeA, revertRequest), true);
      assert.equal(now.cells.length, 1);
      assert.equal(now.dirty, true);
      assert.deepEqual(calls, ["ratio 1", "size 640x360 false"]);
      assert.deepEqual(released, [0]);
    }
  });
});
