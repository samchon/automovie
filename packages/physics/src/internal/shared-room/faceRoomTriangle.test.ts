import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { faceRoomTriangle } from "./faceRoomTriangle";

type Whole = readonly [number, number, number];

describe("faceRoomTriangle", () => {
  test("stands square on the length of a narrow triangle, whichever corner comes first", () => {
    // Both long sides are whole numbers, and twice the third corner misses the far one by about 1.
    for (const scale of [1, 1024, 131_072]) {
      const far: Whole = [1_000_003 * scale, 700_001 * scale, 299_993 * scale];
      const half: Whole = [
        Math.floor(far[0] / 2), Math.floor(far[1] / 2) + 1, Math.floor(far[2] / 2),
      ];
      const corners: readonly Whole[] = [[0, 0, 0], far, half];
      for (const order of [[0, 1, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0], [1, 0, 2], [0, 2, 1]]) {
        const [one, two, three]: readonly Whole[] = order.map((corner) => corners[corner]!);
        const sides: readonly Whole[] = [[one!, two!], [one!, three!], [two!, three!]].map(
          ([from, to]): Whole => [to![0] - from![0], to![1] - from![1], to![2] - from![2]],
        );
        const [u, v]: readonly (readonly bigint[])[] = sides.map((side) => side.map(BigInt));
        const exact: readonly number[] = [0, 1, 2].map((axis) => {
          const [p, q]: readonly number[] = [(axis + 1) % 3, (axis + 2) % 3];
          return Number(u![p!]! * v![q!]! - u![q!]! * v![p!]!);
        });
        const normal = faceRoomTriangle([one!, two!, three!].flat(), 0)!;
        const length: number = Math.hypot(...far);
        // A plane with this normal through one corner misses the others by some units of rounding.
        for (const side of sides) {
          const lift: number = side.reduce((sum, value, axis) => sum + value * normal[axis]!, 0);
          assert.ok(Math.abs(lift) <= 32 * Number.EPSILON * length, `${lift} over ${length}`);
        }
        const along: number = exact.reduce((sum, value, axis) => sum + value * normal[axis]!, 0);
        assert.ok(along >= (1 - 1e-6) * Math.hypot(...exact));
      }
    }
  });
});
