import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMemoryReader } from "./IMemoryReader";
import { createMemoryReader } from "./createMemoryReader";
import { packMarks } from "./packMarks";

describe("The numbers of a memory", (): void => {
  /** Three points against two solids: one is stuck, one only overlaps, and one has a 0 with a sign. */
  const state = { marks: Uint8Array.of(0, 3, 0, 0, 0, 0), anchors: Float64Array.from({ length: 18 }, (_, k) => (k === 3 ? 0.5 : k === 12 ? -0 : 0)), sunk: Float64Array.of(0, 0, 0.001, 0, 0, 0) };

  test("only what differs from nothing is written, and the sign of a 0 does", (): void => {
    assert.deepEqual(packMarks(state, [0, 1, 2], 2), [3, 1, 3, 0.5, 0, 0, 0, 2, 0, 0, 0, 0, 0.001, 4, 0, -0, 0, 0, 0]);
    assert.deepEqual(packMarks(state, [1], 2), [1, 2, 0, 0, 0, 0, 0.001], "of one point alone");
    assert.deepEqual(packMarks({ marks: new Uint8Array(0), anchors: new Float64Array(0), sunk: new Float64Array(0) }, [0, 1], 0), [0], "without a solid");
  });

  test("what was written is read back in rows", (): void => {
    const { rows, take, fits }: IMemoryReader = createMemoryReader(Float64Array.from([...packMarks(state, [0, 1, 2], 2), 7]));
    assert.deepEqual(rows(6).map(([slot, mark]) => [slot, mark]), [[1, 3], [2, 0], [4, 0]]);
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
