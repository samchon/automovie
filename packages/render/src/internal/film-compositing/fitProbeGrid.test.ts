import {
  AutoMovieGeometryFilmShading,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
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

test("computes widened spacing analytically and allocates autoMovieIrradianceGrid once", (): void => {
  function reference(
    box: IAutoMovieFilmShading.IProbes,
    rows: number,
  ): AutoMovieGeometryFilmShading.IIrradianceGrid {
    let grid = AutoMovieGeometryFilmShading.autoMovieIrradianceGrid(box);
    let { spacing } = box;
    while (grid.positions.length > rows) {
      spacing *= Math.max(
        1.05,
        AutoMovieGeometryMath.pow(grid.positions.length / rows, 1 / 3),
      );
      grid = AutoMovieGeometryFilmShading.autoMovieIrradianceGrid({
        ...box,
        spacing,
      });
    }
    return grid;
  }
  for (const [box, rows] of [
    [probes(99, 0, 0), 8],
    [probes(40, 0, 40), 16],
    [probes(10, 10, 10), 64],
  ] as const) {
    const expected = reference(box, rows);
    let minXReads: number = 0;
    const tracked: IAutoMovieFilmShading.IProbes = {
      ...box,
      min: {
        get x(): number {
          ++minXReads;
          return box.min.x;
        },
        y: box.min.y,
        z: box.min.z,
      },
    };
    const actual = fitProbeGrid(tracked, rows);
    assert.deepEqual(actual, expected);
    // Old code materialized every intermediate grid (reading `min.x` per probe: 250+ on 99x0x0,
    // 1,680+ on 40x0x40, 1,331+ on 10x10x10). Analytical fitting reads `min.x` only for the final grid.
    assert.ok(
      minXReads <= expected.positions.length + 10,
      `expected <= ${expected.positions.length + 10} min.x reads, got ${minXReads}`,
    );
  }
});
