import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseState } from "./ILooseState";
import type { IMemoryReader } from "./IMemoryReader";
import { createMemoryReader } from "./createMemoryReader";
import { packMarks } from "./packMarks";

describe("The numbers of a memory", (): void => {
  /** Three points against two solids: one is stuck, one only overlaps, and one touches at a 0 with a sign. */
  const state: Pick<ILooseState, "marks"> = {
    marks: new Map([
      [4, { mark: 1, anchor: [-0, 0, 0], sunk: 0 }], [1, { mark: 3, anchor: [0.5, 0, 0], sunk: 0 }], [2, { mark: 0, anchor: [0, 0, 0], sunk: 0.001 }],
    ]),
  };

  test("only what touches or overlaps is written, by its slot, and the sign of a 0 with it", (): void => {
    assert.deepEqual(packMarks(state, [0, 1, 2], 2), [3, 1, 3, 0.5, 0, 0, 0, 2, 0, 0, 0, 0, 0.001, 4, 1, -0, 0, 0, 0]);
    assert.deepEqual(packMarks(state, [1], 2), [1, 2, 0, 0, 0, 0, 0.001], "of one point alone");
    assert.deepEqual(packMarks({ marks: new Map() }, [0, 1], 0), [0], "without a solid");
  });

  test("what was written is read back in rows", (): void => {
    const { rows, take, fits }: IMemoryReader = createMemoryReader(Float64Array.from([...packMarks(state, [0, 1, 2], 2), 7]));
    assert.deepEqual(rows(6).map(([slot, mark]) => [slot, mark]), [[1, 3], [2, 0], [4, 1]]);
    assert.ok(!fits(), "one number is left");
    assert.deepEqual([...take(1)], [7]);
    assert.ok(fits());
  });

  test("a memory that is too short, or whose count is none, does not fit", (): void => {
    for (const memory of [[], [2, 1, 1], [0.5, 1], [-1], [Infinity], [NaN]]) {
      const { rows, fits }: IMemoryReader = createMemoryReader(Float64Array.from(memory));
      assert.equal(rows(2).length, 0, `${memory}`);
      assert.ok(!fits(), `${memory}`);
    }
  });
});
