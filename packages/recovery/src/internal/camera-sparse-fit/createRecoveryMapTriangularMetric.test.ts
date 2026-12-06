import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryMapTriangularMetric } from "./createRecoveryMapTriangularMetric";

describe("createRecoveryMapTriangularMetric", (): void => {
  // The triangular rows and every scale and pivot are small dyadic numbers,
  // so every expected value below is exact.
  const camera: number[][] = [
    [2, 1],
    [0, 4],
  ];
  const point: number[][] = [
    [2, 1, 0, 1, 0],
    [0, 4, 2, 0, 1],
    [0, 0, 8, 2, 3],
  ];
  const whitened: number[] = [5, 8, 9, 8, 8];
  const physical: number[] = [70, 276, 36, 164, 640];

  test("whitens camera-first coordinates with the point-first factor", (): void => {
    const metric = createRecoveryMapTriangularMetric([point], camera, [[2, 4, 8]], [2, 4]);
    assert.deepEqual(metric.toPhysicalCovector(whitened), physical, "transpose action and original scales");
    const row = metric.whiten({ indices: [0, 1, 2, 3, 4], values: physical, offset: 7 });
    assert.deepEqual([row.indices, row.offset], [[0, 1, 2, 3, 4], 7], "whitened index order and offset");
    assert.deepEqual(row.values, whitened, "transpose substitution");
    assert.deepEqual(metric.unwhiten(whitened), [3 / 4, 1 / 2, 95 / 64, 25 / 64, -1 / 64], "reverse substitution in physical order");
    assert.throws(() => metric.unwhiten([1, 2]), "wrong step width");
  });

  test("declines or refuses an unresolved pivot", (): void => {
    const singular = createRecoveryMapTriangularMetric([point], [[0, 1], [0, 4]], [[2, 4, 8]], [2, 4]);
    const input: Parameters<typeof singular.whiten>[0] = { indices: [0], values: [2], offset: 0 };
    assert.equal(singular.tryWhiten(input), null, "unresolved pivot can decline");
    assert.throws(() => singular.whiten(input), "unresolved pivot can refuse");
  });
});
