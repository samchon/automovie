import assert from "node:assert/strict";
import { test } from "vitest";

import { keepSlopes } from "./keepSlopes";
import { prepareCellSlopes } from "./prepareCellSlopes";

test("a sweep transforms each active tetrahedron once until the wear or mesh changes", (): void => {
  const identity: number[] = [1, 0, -0, 0, 1, 0, 0, 0, 1];
  const slopes: number[] = [-1, -1, -1, 1, 0, 0, -0, 1, 0, 0, 0, 1];
  for (const repeated of [true, false]) {
    for (const count of [4, 2, 4]) {
      const source = Array.from({ length: count * 12 }, (_, i) => count * slopes[i % 12]!);
      const wear = Array.from({ length: count * 9 }, (_, i) => identity[i % 9]!);
      wear[1] = count / 8;
      const input = source.slice();
      let reads: number = 0;
      for (const i of source.keys())
        Object.defineProperty(input, i, { get: () => { ++reads; return source[i]; } });
      const at = prepareCellSlopes(input, wear, repeated);
      assert.equal(reads, 0);
      for (const cell of repeated ? [1, 0, 1, 0, 0] : [1, 0])
        assert.deepEqual(at(cell), keepSlopes(source, wear, cell));
      assert.equal(reads, 72);
    }
  }
});
