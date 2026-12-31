import { nclose } from "@automovie/config";
import { AutoMovieGeometryMetaball } from "@automovie/geometry";
import type { IAutoMovieMetaball, AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMetaballDistance } from "./IMetaballDistance";
import { createMetaball } from "./createMetaball";
import { differentiateMetaballDistance } from "./differentiateMetaballDistance";
import { readMetaballDistance } from "./readMetaballDistance";

describe("differentiateMetaballDistance", (): void => {
  /** Centre, log size and log(hardness - 1) of two overlapping balls. */
  const unknowns: number[][] = [
    [0, 0, 0, 0, Math.log(2)],
    [1.2, 0.1, 0, Math.log(0.8), Math.log(5)],
  ];
  function build(values: number[][]): IAutoMovieMetaball.IBall[] {
    return values.map(([x, y, z, size, excess]: number[], index: number): IAutoMovieMetaball.IBall =>
      createMetaball(`ball-${index}`, [x!, y!, z!], Math.exp(size!), 1 + Math.exp(excess!)));
  }
  function read(values: number[][], point: AutoMovieVector3Tuple): IMetaballDistance {
    const balls: IAutoMovieMetaball.IBall[] = build(values);
    return readMetaballDistance(
      balls, AutoMovieGeometryMetaball.prepare({ version: 1, balls }), point, 10,
    );
  }

  test("agrees with differences of the distance outside, inside and beyond every support", (): void => {
    const step: number = 1e-5;
    for (const [point, type, sign] of [
      [[0.6, 0.9, 0.3], "field", 1],
      [[0.6, 0.5, 0.2], "field", -1],
      [[4, 0, 0], "ball", 1],
    ] as [AutoMovieVector3Tuple, IMetaballDistance["type"], number][]) {
      const distance: IMetaballDistance = read(unknowns, point);
      assert.deepEqual([distance.type, Math.sign(distance.value)], [type, sign]);
      const balls: IAutoMovieMetaball.IBall[] = build(unknowns);
      for (const [index, ball] of balls.entries()) {
        const row: number[] =
          differentiateMetaballDistance(distance, index, ball, point) ?? [0, 0, 0, 0, 0];
        for (const [k, slope] of row.entries()) {
          function shifted(by: number): number {
            const values: number[][] = structuredClone(unknowns);
            values[index]![k] = values[index]![k]! + by;
            return read(values, point).value;
          }
          // The central difference errs by the third derivative times h² / 6.
          const difference: number = (shifted(step) - shifted(-step)) / (2 * step);
          assert.ok(nclose(slope, difference, 1e-7), `${type} ${index}/${k}: ${slope} ${difference}`);
        }
      }
    }
  });

  test("leaves the visible sphere of a lone ball where its hardness changes", (): void => {
    const balls: IAutoMovieMetaball.IBall[] = [createMetaball("lone", [0, 0, 0], 2, 5)];
    const point: AutoMovieVector3Tuple = [0, 2, 0];
    const distance: IMetaballDistance = readMetaballDistance(
      balls, AutoMovieGeometryMetaball.prepare({ version: 1, balls }), point, 10,
    );
    // A larger size brings the surface closer by as much, d log d / d d = 1 / d.
    const expected: number[] = [0, -1, 0, -2, 0];
    const row: number[] = differentiateMetaballDistance(distance, 0, balls[0]!, point)!;
    assert.ok(nclose(distance.value, 0, 1e-12));
    for (const [k, value] of expected.entries())
      assert.ok(nclose(row[k]!, value, 1e-12), `${k}: ${row[k]}`);
  });
});
