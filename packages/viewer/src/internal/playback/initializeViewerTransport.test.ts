import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportState } from "./IViewerTransportState";
import { initializeViewerTransport } from "./initializeViewerTransport";

describe("initializeViewerTransport", (): void => {
  const place = (): void => {};

  test("reads only the selected source rate once at startup", (): void => {
    for (const size of [8, 16]) {
      let reads: number = 0;
      let terms: number = 0;
      for (let i = 0; i < size; ++i) {
        const source: AutoMovieViewerTransport.IOptions = {
          place,
          available: { start: 0, end: 2 },
          get frameRate() {
            ++reads;
            return {
              get numerator(): number {
                ++terms;
                return 24;
              },
              denominator: 1,
            };
          },
          settings: { grid: null },
        };
        assert.equal(initializeViewerTransport(source).snapshot.grid, null);
        assert.equal(reads, i);
        source.settings = {};
        const { snapshot } = initializeViewerTransport(source);
        assert.equal(snapshot.grid?.rate.numerator, 24);
      }
      assert.deepEqual([reads, terms], [size, size]);
    }
  });

  test("opens stopped at the available start, in real time on the frame grid", (): void => {
    const available: AutoMovieViewerTransport.IRange = { start: 1, end: 4 };
    const { snapshot, available: kept }: IViewerTransportState =
      initializeViewerTransport({
        place,
        available,
        frameRate: { numerator: 24000, denominator: 1001 },
      });
    available.end = 2;
    assert.deepEqual(kept, { start: 1, end: 4 });
    assert.deepEqual(snapshot, {
      seconds: 1, side: null, wanted: 1, playing: false, sound: true,
      error: null, clock: "film", interval: [1, 4],
      grid: { rate: { numerator: 24000, denominator: 1001 }, origin: 0 },
      rate: 1, mode: "once", jump: 0,
    });
  });

  test("starts with every setting a caller declares, at its interval's start", (): void => {
    const settings: AutoMovieViewerTransport.IChange = {
      clock: "production", interval: [2, 3], grid: null, rate: 7, mode: "loop",
    };
    const { snapshot }: IViewerTransportState = initializeViewerTransport({
      place,
      available: { start: 1, end: 4 },
      frameRate: { numerator: 10, denominator: 1 },
      settings,
    });
    assert.deepEqual({ ...snapshot, ...settings }, snapshot);
    assert.equal(snapshot.seconds, 2);
  });

  test("refuses what the film clock cannot play", (): void => {
    for (const [start, end, numerator] of [
      [2, 2, 10],
      [3, 2, 10],
      [0, 4, 0],
      [0, 4, -1],
    ] as const)
      assert.throws((): void => {
        initializeViewerTransport({
          place,
          available: { start, end },
          frameRate: { numerator, denominator: 1 },
        });
      }, /cannot advance/u);
  });
});
