import { AutoMovieEngineMatrix3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanMountReachCircle } from "./IHumanMountReachCircle";

/**
 * The circle `a + b cos θ + c sin θ` through three points at three angles:
 * per coordinate, the 3 by 3 linear system of the samples, solved by Cramer's
 * rule.
 * Parameter angles: The three angles, radians, distinct.
 * Returns: A reader of the three world-metre points, returning their circle
 * vectors with the fixed matrix rows and denominator shared.
 */
export function prepareHumanMountReachCircle(
  angles: readonly [number, number, number],
): (
  points: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
) => Omit<IHumanMountReachCircle, "side" | "reach"> {
  const rows: [number, number, number][] = angles.map(
    (turn: number): [number, number, number] => [
      1,
      Math.cos(turn),
      Math.sin(turn),
    ],
  );
  const whole: number = AutoMovieEngineMatrix3.determinantOfRows(rows);
  // One coordinate of the three points: each column of the system replaced by it, over the fixed denominator.
  const solve = (
    points: readonly [
      IAutoMovieVector3,
      IAutoMovieVector3,
      IAutoMovieVector3,
    ],
    axis: keyof IAutoMovieVector3,
  ): [number, number, number] =>
    [0, 1, 2].map(
      (column: number): number =>
        AutoMovieEngineMatrix3.determinantOfRows(
          rows.map((row: [number, number, number], i: number): number[] =>
            row.map((v: number, j: number): number =>
              j === column ? points[i]![axis] : v,
            ),
          ),
        ) / whole,
    ) as [number, number, number];
  return (
    points: readonly [
      IAutoMovieVector3,
      IAutoMovieVector3,
      IAutoMovieVector3,
    ],
  ): Omit<IHumanMountReachCircle, "side" | "reach"> => {
    const x: [number, number, number] = solve(points, "x");
    const y: [number, number, number] = solve(points, "y");
    const z: [number, number, number] = solve(points, "z");
    return {
      a: { x: x[0], y: y[0], z: z[0] },
      b: { x: x[1], y: y[1], z: z[1] },
      c: { x: x[2], y: y[2], z: z[2] },
    };
  };
}
