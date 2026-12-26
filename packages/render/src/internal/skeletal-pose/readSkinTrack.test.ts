import type { IAutoMovieSkinSurface, IAutoMovieSkinTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readSkinTrack } from "./readSkinTrack";

/** A track whose surface jumps at the second 1. The unit of each surface is its number. */
const TRACK: IAutoMovieSkinTrack = {
  part: "skin",
  reach: new Int32Array(0),
  keys: [0, 1, 1, 3].map((second, unit) => ({
    second,
    surface: {
      corrected: new Int16Array(0), unit, shading: new Int16Array(0), vertices: new Int32Array(0),
      shifts: new Float64Array(0), shaded: new Int32Array(0), turns: new Float32Array(0),
    } satisfies IAutoMovieSkinSurface,
  })),
};

test("reads a track between its keys, by the side at a jump, and holds its ends", (): void => {
  for (const [second, side, expected] of [
    [-1, "right", [[0, 1]]],
    [0, "left", [[0, 1]]],
    [0, "right", [[0, 1]]],
    [0.25, "right", [[0, 0.75], [1, 0.25]]],
    [1, "left", [[1, 1]]],
    [1, "right", [[2, 1]]],
    [2.5, "left", [[2, 0.25], [3, 0.75]]],
    [3, "right", [[3, 1]]],
    [9, "left", [[3, 1]]],
  ] as const)
    assert.deepEqual(
      readSkinTrack(TRACK, second, side)
        .filter(({ weight }) => weight !== 0)
        .map(({ surface, weight }) => [surface.unit, weight]),
      expected,
      `${second} s ${side}`,
    );
});

test("binary search matches linear lookup across many keys and jump discontinuities", (): void => {
  const times: number[] = [];
  for (let i: number = 0; i < 80; ++i) {
    const t: number = i * 0.25;
    times.push(t);
    if (i % 7 === 0) times.push(t);
  }
  const dense: IAutoMovieSkinTrack = {
    part: "skin",
    reach: new Int32Array(0),
    keys: times.map((second: number, unit: number) => ({
      second,
      surface: {
        corrected: new Int16Array(0), unit, shading: new Int16Array(0), vertices: new Int32Array(0),
        shifts: new Float64Array(0), shaded: new Int32Array(0), turns: new Float32Array(0),
      } satisfies IAutoMovieSkinSurface,
    })),
  };
  const probes: number[] = [-1, 0, 0.1, 1.75, 3.5, 3.625, 10.5, 19.75, 25];
  for (const second of probes) {
    for (const side of ["left", "right"] as const) {
      const behind: number = dense.keys.findIndex((key) =>
        side === "left" ? key.second >= second : key.second > second,
      );
      const refTo: IAutoMovieSkinTrack.IKey = dense.keys.at(behind)!;
      const refFrom: IAutoMovieSkinTrack.IKey = behind > 0 ? dense.keys[behind - 1]! : refTo;
      const refShare: number = refFrom === refTo ? 1 : (second - refFrom.second) / (refTo.second - refFrom.second);
      const actual = readSkinTrack(dense, second, side);
      assert.deepEqual(
        actual.map(({ surface, weight }) => [surface.unit, weight]),
        [[refFrom.surface.unit, 1 - refShare], [refTo.surface.unit, refShare]],
        `${second} s ${side}`,
      );
    }
  }
});
