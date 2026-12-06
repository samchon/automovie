import type {
  IAutoMovieDeliveredCutEntry,
  IAutoMoviePlaybackEntry,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planDeliveredCut } from "./planDeliveredCut";

describe("planDeliveredCut", (): void => {
  function entry(index: number, start: number, playbackRate?: number): IAutoMoviePlaybackEntry {
    return {
      entry: index,
      shot: `shot-${index}`,
      start,
      played: 1,
      offset: 0.25,
      ...(playbackRate === undefined ? {} : { playbackRate }),
    };
  }

  function ranges(entries: IAutoMoviePlaybackEntry[], times: number[]): [number, number][] {
    return planDeliveredCut({ timeline: { entries, runtime: 4 }, times }).map(
      (row: IAutoMovieDeliveredCutEntry): [number, number] => row.liveFrames,
    );
  }

  // Frames at 0, 0.5, 1 and 1.5 output seconds.
  const times: number[] = [0, 0.5, 1, 1.5];

  test("makes a frame live in the last entry starting at or before its instant", (): void => {
    // Entry 1 starts exactly on frame 2; entry 2 between frames 2 and 3.
    assert.deepEqual(ranges([entry(0, 0), entry(1, 1), entry(2, 1.25)], times), [
      [0, 2],
      [2, 3],
      [3, 4],
    ]);
    // Frames before the first start belong to the first entry.
    assert.deepEqual(ranges([entry(0, 0.75), entry(1, 1)], times), [
      [0, 2],
      [2, 4],
    ]);
  });

  test("gives a passed-over or unreached entry an empty range that keeps the tiling", (): void => {
    // Entry 1 is overtaken by entry 2 before frame 2; entry 3 starts after the last frame.
    assert.deepEqual(ranges([entry(0, 0), entry(1, 0.7), entry(2, 0.8), entry(3, 2)], times), [
      [0, 2],
      [2, 2],
      [2, 4],
      [4, 4],
    ]);
  });

  test("copies each entry's cut fields and its playback rate only when present", (): void => {
    const rows: IAutoMovieDeliveredCutEntry[] = planDeliveredCut({
      timeline: { entries: [entry(0, 0), entry(1, 1, 2)], runtime: 4 },
      times,
    });
    assert.deepEqual(rows, [
      { entry: 0, shot: "shot-0", start: 0, played: 1, offset: 0.25, liveFrames: [0, 2] },
      { entry: 1, shot: "shot-1", start: 1, played: 1, offset: 0.25, playbackRate: 2, liveFrames: [2, 4] },
    ]);
    assert.deepEqual(rows.map((row: IAutoMovieDeliveredCutEntry): boolean => "playbackRate" in row), [false, true]);
  });

  test("refuses a timeline without entries", (): void => {
    assert.throws(
      (): unknown => planDeliveredCut({ timeline: { entries: [], runtime: 0 }, times }),
      /at least one timeline entry/u,
    );
  });
});
