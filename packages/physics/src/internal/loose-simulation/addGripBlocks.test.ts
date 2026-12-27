import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseSystem } from "./ILooseSystem";
import { addGripBlocks } from "./addGripBlocks";

const STIFFNESS: readonly number[] = [3.1, -0.7, 0.45, 0.2, 5.3, -1.1, 0.9, 0.35, 2.7];
const SIZES: readonly number[] = [6, 3, 6];

/** Two bodies with a point between them, and one point that is led. */
const GRIPS: readonly ILooseGrip[] = [
  { node: 0, point: -1, share: 1, arm: [0.3, -0.21, 0.17] },
  { node: 1, point: 4, share: 0.4, arm: null },
  { node: -1, point: 5, share: 0.6, arm: null },
  { node: 2, point: -1, share: -1, arm: [-0.11, 0.07, 0.42] },
];

test("a force that rises with a way adds J' K J of both sides to their block", (): void => {
  const offsets: Map<number, number> = new Map();
  let numbers: number = 0;
  for (const [row, tall] of SIZES.entries())
    for (const [column, wide] of SIZES.entries()) {
      offsets.set(row * SIZES.length + column, numbers);
      numbers += tall * wide;
    }
  const values: Float64Array = new Float64Array(numbers);
  addGripBlocks({ elimination: { sizes: SIZES, offsets }, values } as unknown as ILooseSystem, GRIPS, GRIPS, STIFFNESS);

  const expected: Float64Array = new Float64Array(numbers);
  for (const one of GRIPS)
    for (const other of GRIPS) {
      if (one.node < 0 || other.node < 0) continue;
      const [rows, columns] = [moveOf(one), moveOf(other)];
      const [tall, wide] = [rows[0]!.length, columns[0]!.length];
      for (let row: number = 0; row < tall; ++row)
        for (let column: number = 0; column < wide; ++column) {
          let sum: number = 0;
          for (let a: number = 0; a < 3; ++a) for (let b: number = 0; b < 3; ++b) sum += rows[a]![row]! * STIFFNESS[3 * a + b]! * columns[b]![column]!;
          expected[offsets.get(one.node * SIZES.length + other.node)! + wide * row + column]! += one.share * other.share * sum;
        }
    }
  assert.deepEqual(values, expected);
});

/** How a place moves with its node, one row for each axis: the way of the node, and for a body its turn too. */
function moveOf({ arm }: ILooseGrip): readonly (readonly number[])[] {
  if (!arm) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const [x, y, z] = arm;
  return [[1, 0, 0, 0, z, -y], [0, 1, 0, -z, 0, x], [0, 0, 1, y, -x, 0]];
}
