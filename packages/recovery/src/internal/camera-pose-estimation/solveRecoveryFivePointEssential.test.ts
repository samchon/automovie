import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { createRecoveryMapPoses } from "../test/recovery/createRecoveryMapPoses";
import { solveRecoveryFivePointEssential } from "./solveRecoveryFivePointEssential";

describe("solveRecoveryFivePointEssential", (): void => {
  const truth: IAutoMovieRecoveryMapPose = createRecoveryMapPoses()[1]!;
  function see({ rotation, translation }: IAutoMovieRecoveryMapPose, point: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple {
    return [0, 1, 2].map(
      (row: number): number =>
        rotation[3 * row]! * point[0] + rotation[3 * row + 1]! * point[1] + rotation[3 * row + 2]! * point[2] + translation[row]!,
    ) as AutoMovieVector3Tuple;
  }
  function aim(point: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple {
    const length: number = Math.hypot(...point);
    return [point[0] / length, point[1] / length, point[2] / length];
  }

  /** The unit essential matrix `[t] R`. */
  function essential({ rotation, translation: [x, y, z] }: IAutoMovieRecoveryMapPose): number[] {
    const cross: number[] = [0, -z, y, z, 0, -x, -y, x, 0];
    const product: number[] = [0, 1, 2].flatMap((row: number): number[] =>
      [0, 1, 2].map((column: number): number => [0, 1, 2].reduce((sum: number, k: number): number => sum + cross[3 * row + k]! * rotation[3 * k + column]!, 0)),
    );
    const length: number = Math.hypot(...product);
    return product.map((value: number): number => value / length);
  }

  for (const [name, depth] of [
    ["in space", (_x: number, _y: number, at: number): number => 7 + ((at * 5) % 11) / 3],
    ["on a plane", (x: number, y: number): number => 8 + x / 2 - y / 3],
  ] as const)
    test(`finds the true matrix among those of five points ${name}`, (): void => {
      const expected: number[] = essential(truth);
      for (let k: number = 0; k < 20; k++) {
        const points: AutoMovieVector3Tuple[] = [0, 1, 2, 3, 4].map((i: number): AutoMovieVector3Tuple => {
          const x: number = (((7 * k + 11 * i * i) % 23) - 11) / 5,
            y: number = (((13 * k + 5 * i) % 29) - 14) / 6;
          return [x, y, depth(x, y, k + i * i * i)];
        });
        const first: AutoMovieVector3Tuple[] = points.map(aim),
          second: AutoMovieVector3Tuple[] = points.map((point): AutoMovieVector3Tuple => aim(see(truth, point)));
        const found: number[][] = solveRecoveryFivePointEssential(first, second, 64);
        assert.ok(found.length <= 10);
        assert.ok(
          found.some((matrix: number[]): boolean =>
            Math.abs(1 - Math.abs(matrix.reduce((sum: number, value: number, i: number): number => sum + value * expected[i]!, 0))) <= 1e-12,
          ),
          `draw ${k}`,
        );
        for (const matrix of found)
          first.forEach((ray: AutoMovieVector3Tuple, i: number): void => {
            const incidence: number = second[i]!.reduce(
              (sum: number, value: number, row: number): number =>
                sum + value * (matrix[3 * row]! * ray[0] + matrix[3 * row + 1]! * ray[1] + matrix[3 * row + 2]! * ray[2]),
              0,
            );
            assert.ok(Math.abs(incidence) <= 1e-12, `pair ${i} of draw ${k}`);
          });
      }
    });

  test("finds nothing for pairs that repeat", (): void => {
    const ray: AutoMovieVector3Tuple = [0, 0, 1];
    assert.deepEqual(solveRecoveryFivePointEssential([ray, ray, ray, ray, ray], [ray, ray, ray, ray, ray], 64), []);
  });

  test("recovers poses across symmetric and axis-aligned configurations where one affine chart degenerates", (): void => {
    // Pure sideways translation along X with identity rotation and symmetric rays tests
    // the projective chart fallback when one nullspace coordinate vanishes.
    const sideways: IAutoMovieRecoveryMapPose = {
      rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      translation: [1, 0, 0],
    };
    const expected: number[] = essential(sideways);
    const points: AutoMovieVector3Tuple[] = [
      [-1, -1, 4],
      [1, -1, 5],
      [1, 1, 6],
      [-1, 1, 7],
      [0, 0.5, 4.5],
    ];
    const first: AutoMovieVector3Tuple[] = points.map(aim);
    const second: AutoMovieVector3Tuple[] = points.map((p): AutoMovieVector3Tuple => aim(see(sideways, p)));
    const found: number[][] = solveRecoveryFivePointEssential(first, second, 64);
    assert.ok(
      found.some((matrix: number[]): boolean =>
        Math.abs(1 - Math.abs(matrix.reduce((sum: number, value: number, i: number): number => sum + value * expected[i]!, 0))) <= 1e-12,
      ),
    );
  });
});
