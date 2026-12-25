import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieFluidDomain } from "@automovie/interface";

import { fluidDomain } from "../test/motions/fluidDomain";
import { simulateFluidDomain } from "./simulateFluidDomain";

test("fluid runs along X as it runs along Z", (): void => {
  const [columns, rows] = [4, 3];
  const cells: readonly number[] = Array.from({ length: columns * rows }, (_, cell) => cell);
  const solver: IAutoMovieFluidDomain["solver"] = { fixedStepDuration: 0.02, gravity: 8, drag: 0.1, dryDepth: 0, referenceDepth: 1, maxSteps: 100 };
  const bed: readonly number[] = cells.map((cell) => ((cell * 5) % 7) * 0.02);
  const solid: readonly boolean[] = cells.map((cell) => cell === 6);
  const depth: readonly number[] = cells.map((cell) => (solid[cell] ? 0 : 0.5 + ((cell * 3) % 5) * 0.05));
  const lying: IAutoMovieFluidDomain = fluidDomain({
    grid: { columns, rows, cellX: 0.5, cellZ: 0.7, origin: { x: 0, y: 0, z: 0 } }, solver,
    boundaries: { xMin: "open", xMax: "wall", zMin: "wall", zMax: "open" },
    bed: [...bed], depth: [...depth], solid: [...solid],
  });

  /** The list of a grid of so many columns with its rows and columns exchanged. */
  const turn = <T>(list: ArrayLike<T>, width: number): T[] =>
    Array.from({ length: list.length }, (_, at) => {
      const height: number = list.length / width;
      return list[(at % height) * width + Math.floor(at / height)];
    });
  const turned: IAutoMovieFluidDomain = fluidDomain({
    grid: { columns: rows, rows: columns, cellX: 0.7, cellZ: 0.5, origin: { x: 0, y: 0, z: 0 } }, solver,
    boundaries: { xMin: "wall", xMax: "open", zMin: "open", zMax: "wall" },
    bed: turn(bed, columns), depth: turn(depth, columns), solid: turn(solid, columns),
  });
  for (const step of [1, 7, 40]) {
    const [first, second] = [lying, turned].map((domain) => simulateFluidDomain(domain, step));
    assert.deepEqual([...second.depth], turn(first.depth, columns));
    assert.deepEqual([...second.velocityZ], turn(first.velocityX, columns + 1));
    assert.deepEqual([...second.velocityX], turn(first.velocityZ, columns));
  }
});
