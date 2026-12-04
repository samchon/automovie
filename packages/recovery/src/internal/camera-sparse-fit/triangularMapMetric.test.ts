import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createRecoveryMapTriangularMetric } from "./createRecoveryMapTriangularMetric";
import { validateRecoveryMapMetricScaleSet } from "./validateRecoveryMapMetricScaleSet";

describe("camera map triangular metric", (): void => {
  const point = [[2, 1, 0, 2], [0, 3, 1, 0], [0, 0, 4, 1]];
  const scales = { cameraScales: [2], pointScales: [[3, 4, 5]] };

  test("solves the camera and coupled point coordinates in the admitted physical scales", (): void => {
    const metric = createRecoveryMapTriangularMetric([point], [[5]], scales.pointScales, scales.cameraScales);
    assert.equal(metric.width, 4);
    // The scaled physical step is [2, 6, 12, 20]. The first row gives
    // camera 10 and the three point rows give 28, 56 and 82.
    assert.deepEqual(metric.unwhiten([10, 28, 56, 82]), [1, 2, 3, 4]);
    assert.throws(() => metric.unwhiten([10, 28, 56]), /metric width mismatch/u);
  });

  test("transforms covectors by the transposed factor and retains affine offsets", (): void => {
    const metric = createRecoveryMapTriangularMetric([point], [[5]], scales.pointScales, scales.cameraScales);
    // Transpose gives [13, 4, 11, 19] before multiplying the column scales.
    assert.deepEqual(metric.toPhysicalCovector([1, 2, 3, 4]), [26, 12, 44, 95]);
    assert.deepEqual(metric.whiten({ indices: [0, 1, 2, 3], values: [26, 12, 44, 95], offset: 7 }), {
      indices: [0, 1, 2, 3], values: [1, 2, 3, 4], offset: 7,
    });
  });

  test("separates invalid column scales from admissible but unresolved triangular actions", (): void => {
    assert.doesNotThrow(() => validateRecoveryMapMetricScaleSet(scales));
    assert.throws(
      () => validateRecoveryMapMetricScaleSet({ ...scales, pointScales: [[3, 0, 5]] }),
      /matching positive original scales/u,
    );
    const metric = createRecoveryMapTriangularMetric([point], [[0]], scales.pointScales, scales.cameraScales);
    const row = { indices: [0], values: [1], offset: 0 };
    assert.equal(metric.tryWhiten(row), null);
    assert.throws(() => metric.whiten(row), /unresolved triangular metric action/u);
  });
});
