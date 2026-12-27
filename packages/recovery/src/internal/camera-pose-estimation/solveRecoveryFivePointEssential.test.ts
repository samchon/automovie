import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMapPose } from "../contracts";

import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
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

  test("recovers poses when the solution lies on or near chart 0 infinity (c3 ≈ 0 with c2 ≠ 0 and c2 ≈ 0)", (): void => {
    const dot = (a: readonly number[], b: readonly number[]): number =>
      a.reduce((sum: number, value: number, i: number): number => sum + value * b[i]!, 0);
    const cases: readonly {
      readonly name: string;
      readonly pose: IAutoMovieRecoveryMapPose;
      readonly points: readonly AutoMovieVector3Tuple[];
      readonly expectC2Zero: boolean;
    }[] = [
      {
        // First four points lie on the exact binary64 plane x = 0.5 (second_z = -0.5 + 0.5 === 0)
        // and the fifth lies on the x-axis (first_y === first_z === 0), leaving exact
        // zero columns only at indices 7 and 8 while columns 0..6 have rank 5.
        // decomposeSingularMatrix therefore sorts basis[2] = e7 (|E[7]| = 1/sqrt(2.5))
        // and basis[3] = e8 (E[8] = 0), placing the true pose at c3 = 0, c2 != 0.
        name: "c3 = 0, c2 != 0",
        pose: { rotation: [0, 0, 1, 0, 1, 0, -1, 0, 0], translation: [1, 0, 0.5] },
        points: [
          [0.5, 0, 1],
          [0.5, 1, 1],
          [0.5, 1, 2],
          [0.5, 2, 1],
          [2, 0, 0],
        ],
        expectC2Zero: false,
      },
      {
        // Points in XZ plane (y = 0) with pure Y translation force exact zero columns
        // at indices 1, 4, 7 and E in col 2, so basis[1] = ±E and basis[2], basis[3] have c2 = c3 = 0.
        name: "c3 = 0, c2 = 0",
        pose: { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [0, 1, 0] },
        points: [
          [-2, 0, 4],
          [-1, 0, 5],
          [0, 0, 6],
          [1, 0, 4.5],
          [2, 0, 7],
        ],
        expectC2Zero: true,
      },
      {
        // Small X perturbation breaks exact zero in c3 so chart 0 sees tiny ill-conditioned pivots.
        name: "c3 ~ 1e-9, c2 = 0",
        pose: { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [1e-9, 1, 0] },
        points: [
          [-2, 0, 4],
          [-1, 0, 5],
          [0, 0, 6],
          [1, 0, 4.5],
          [2, 0, 7],
        ],
        expectC2Zero: true,
      },
    ];
    for (const item of cases) {
      const expected: number[] = essential(item.pose);
      const first: AutoMovieVector3Tuple[] = item.points.map(aim);
      const second: AutoMovieVector3Tuple[] = item.points.map(
        (p): AutoMovieVector3Tuple => aim(see(item.pose, p)),
      );
      const rows: number[][] = first.map(
        (a: AutoMovieVector3Tuple, i: number): number[] =>
          second[i]!.flatMap((b: number): number[] =>
            a.map((value: number): number => b * value),
          ),
      );
      const factors = decomposeRecoveryMatrix(rows, 64);
      assert.equal(factors.numericalRank, 5, item.name);
      const basis: readonly (readonly number[])[] = factors.rightColumns.slice(5, 9);
      // Confirm the case actually places the true solution at or near chart 0's infinity.
      assert.ok(Math.abs(dot(basis[3]!, expected)) < 1e-6, `${item.name}: c3`);
      if (item.expectC2Zero)
        assert.ok(Math.abs(dot(basis[2]!, expected)) < 1e-6, `${item.name}: c2`);
      else
        assert.ok(Math.abs(dot(basis[2]!, expected)) > 0.5, `${item.name}: c2`);
      const found: number[][] = solveRecoveryFivePointEssential(first, second, 64);
      assert.ok(
        found.some(
          (matrix: number[]): boolean =>
            Math.abs(1 - Math.abs(dot(matrix, expected))) <= 1e-12,
        ),
        item.name,
      );
    }
  });
});
