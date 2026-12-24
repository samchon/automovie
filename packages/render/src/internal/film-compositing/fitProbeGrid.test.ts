import type { IAutoMovieFilmShading } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fitProbeGrid } from "./fitProbeGrid";

const probes = (x: number, y: number, z: number): IAutoMovieFilmShading.IProbes =>
  ({ min: { x: 0, y: 0, z: 0 }, max: { x, y, z }, spacing: 1, layer: 1, revision: "0" });

test("keeps the asked spacing where every probe has a row and widens it where not", (): void => {
  // Four probes along each axis.
  const room: IAutoMovieFilmShading.IProbes = probes(3, 3, 3);
  for (const rows of [undefined, 64]) {
    const { spacing, positions } = fitProbeGrid(room, rows);
    assert.deepEqual([spacing, positions.length], [1, 64]);
  }
  for (const box of [room, probes(99, 0, 0), probes(40, 0, 40)])
    for (const rows of [63, 8, 1]) {
      const { spacing, counts, positions } = fitProbeGrid(box, rows);
      assert.ok(spacing > 1);
      assert.ok(positions.length >= 1 && positions.length <= rows, `${positions.length} of ${rows}`);
      assert.equal(counts.x * counts.y * counts.z, positions.length);
    }
});
