import assert from "node:assert/strict";
import { test } from "vitest";

import { keepSlopes } from "./keepSlopes";
import { prepareCellSlopes } from "./prepareCellSlopes";
import { withLooseWorkspace } from "./withLooseWorkspace";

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

      let work = 0, live = 0;
      withLooseWorkspace({
        debit(resource, n = 1) {
          if (resource === "operations") work += n;
        },
        reserve(bytes) {
          live += bytes;
          return () => { live -= bytes; };
        },
      }, (workspace) => {
        const observed = prepareCellSlopes(source, wear, repeated, workspace);
        for (const cell of [1, 0, 1, 0, 0]) assert.deepEqual(observed(cell), keepSlopes(source, wear, cell));
        assert.equal(work, repeated ? 2 : 5);
        assert.equal(live, work * 12 * Float64Array.BYTES_PER_ELEMENT);
      });
      assert.equal(live, 0);
    }
  }
});

test("unit tetrahedron gradients follow shear and corner order without retaining a previous sweep", (): void => {
  const slopes = [-1, -1, -1, 1, 0, 0, 0, 1, 0, 0, 0, 1];
  const wear = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  for (const shear of [0.25, -0.5, 0.25]) {
    wear[1] = shear;
    const shifted = [-1, -1 - shear, -1, 1, shear, 0, 0, 1, 0, 0, 0, 1];
    for (const start of [0, 3]) {
      const rotated = (values: number[]) => [...values.slice(start), ...values.slice(0, start)];
      const at = prepareCellSlopes(rotated(slopes), wear, true);
      const gradient = at(0);
      assert.deepEqual(Array.from(gradient), rotated(shifted));
      assert.equal(at(0), gradient);
    }
  }
});
