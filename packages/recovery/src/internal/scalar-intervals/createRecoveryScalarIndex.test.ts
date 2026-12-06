import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryScalarIndex } from "./createRecoveryScalarIndex";

const triangles: readonly (readonly [number, number, number])[] = [[0, 1, 2], [3, 4, 5]];
const heights: readonly number[] = [0, 1, 2, 1, 1, 1];

test("includes tied face endpoints in cuts while excluding them from open slabs", (): void => {
  // Face zero spans [0, 2]. Face one lies at 1, an open slab endpoint.
  const index = createRecoveryScalarIndex(triangles, heights);
  assert.deepEqual(
    [index.cut(0), index.cut(1), index.cut(2), index.cut(100), index.slab(0, 1), index.slab(0, 2)],
    [[0], [0, 1], [0], [], [0], [0, 1]],
  );
});

test("sorts hits by original face ordinal and owns every result across shuffled reads", (): void => {
  const index = createRecoveryScalarIndex(
    [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11]],
    [3, 4, 5, 0, 2, 5, 3, 3, 3, 2, 3, 4],
  );
  const tied = index.cut(3);
  assert.deepEqual(index.slab(3, 4), [0, 1, 3]);
  assert.deepEqual(index.cut(5), [0, 1]);
  assert.deepEqual(index.cut(3), [0, 1, 2, 3]);
  assert.notEqual(index.cut(3), tied);
  assert.deepEqual(tied, [0, 1, 2, 3]);
});

test("rejects an empty height chart, an unknown face address and a reversed slab", (): void => {
  assert.throws(() => createRecoveryScalarIndex(triangles, []), /Scalar heights are required/);
  assert.throws(
    () => createRecoveryScalarIndex([[0, 6, 2]], heights),
    /Face addresses do not align with scalar heights/,
  );
  const index = createRecoveryScalarIndex(triangles, heights);
  assert.throws(() => index.slab(2, 1), /Ordered scalar query required/);
  assert.throws(() => index.slab(1, 1), /Ordered scalar query required/);
});
