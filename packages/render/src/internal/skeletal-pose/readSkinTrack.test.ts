import type { IAutoMovieSkinSurface, IAutoMovieSkinTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { locateSkinKey } from "./locateSkinKey";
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

test("only the stated extent of a single key proves a surface", (): void => {
  const track = { ...TRACK, keys: [{ ...TRACK.keys[0]!, heldUntil: 0.75 }] };
  assert.equal(locateSkinKey(track, 0.713, "right"), 0);
  assert.equal(locateSkinKey(track, 0.75, "left"), 0);
  assert.ok(locateSkinKey(track, 0.75, "right") < 0);
  assert.ok(locateSkinKey(track, 0.751, "left") < 0);
  assert.ok(locateSkinKey(track, -1, "right") < 0);
  assert.ok(locateSkinKey({ ...TRACK, keys: [TRACK.keys[0]!] }, 0.713, "right") < 0);
  assert.deepEqual(readSkinTrack(track, 0.713, "right"), [{ surface: TRACK.keys[0]!.surface, weight: 1 }]);
});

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
