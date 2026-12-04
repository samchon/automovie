import { assert, test } from "../../../../tooling/test-runner/src/support/unit";

import { AutoMovieRecoveryScalarIndex } from "../index";

test("queries closed cuts and open slabs in source order and refuses malformed charts", (): void => {
  // Face zero spans [0, 2]. Face one lies at 1, an open slab endpoint.
  const triangles: [number, number, number][] = [[0, 1, 2], [3, 4, 5]];
  const heights: number[] = [0, 1, 2, 1, 1, 1];
  const index: ReturnType<typeof AutoMovieRecoveryScalarIndex.create> =
    AutoMovieRecoveryScalarIndex.create(triangles, heights);
  assert.deepStrictEqual(
    [
      index.cut(0),
      index.cut(1),
      index.cut(2),
      index.cut(100),
      index.slab(0, 1),
      index.slab(0, 2),
    ],
    [[0], [0, 1], [0], [], [0], [0, 1]],
  );
  assert.throws(
    () => AutoMovieRecoveryScalarIndex.create(triangles, []),
    { message: "Scalar heights are required" },
  );
  assert.throws(
    () => AutoMovieRecoveryScalarIndex.create([[0, 6, 2]], heights),
    { message: "Face addresses do not align with scalar heights" },
  );
  assert.throws(() => index.slab(2, 1), {
    message: "Ordered scalar query required",
  });
});
