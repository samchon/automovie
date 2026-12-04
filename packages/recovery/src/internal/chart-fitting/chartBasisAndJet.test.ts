import { assert, describe, test } from "../../../../../test/src/support/unit";
import { computeRecoveryCubicBasis } from "./computeRecoveryCubicBasis";
import { createRecoveryChartPhysicalJet } from "./createRecoveryChartPhysicalJet";

describe("chart coefficients and physical tangents", (): void => {
  test("returns endpoint interpolation and the ordered cubic weights at one quarter", (): void => {
    assert.deepEqual(computeRecoveryCubicBasis(0), [1, 0, 0, 0]);
    assert.deepEqual(computeRecoveryCubicBasis(1), [0, 0, 0, 1]);
    assert.deepEqual(computeRecoveryCubicBasis(0.25), [27 / 64, 27 / 64, 9 / 64, 1 / 64]);
  });

  test("converts a sheared triangle into two orthogonal physical derivative observations", (): void => {
    // World X moves chart u by 1/2 per mm. World Y moves chart u,v by
    // (-1/8, 1/4) per mm. These directions are scaled by length 8 and
    // divided by the respective leaf widths 2 and 4.
    const input: Parameters<typeof createRecoveryChartPhysicalJet>[0] = {
      pointsMm: [[10, 20, 30], [12, 20, 30], [11, 24, 30]],
      parameters: [[0, 0], [1, 0], [0, 1]],
      bounds: [0, 2, 0, 4],
      lengthMm: 8,
    };
    assert.deepEqual(createRecoveryChartPhysicalJet(input), {
      directions: [
        { du: 2, dv: 0, targetMm: [8, 0, 0] },
        { du: -0.5, dv: 0.5, targetMm: [0, 8, 0] },
      ],
      sourceAreaMm2: 4,
      determinantUv: 1,
      tangentScaleRatio: 0.5,
      reconstructionErrorMm: 0,
    });
    assert.throws(
      () => createRecoveryChartPhysicalJet({ ...input, bounds: [0, 0, 0, 4] }),
      /positive representable affine leaf/u,
    );
    assert.throws(
      () => createRecoveryChartPhysicalJet({ ...input, parameters: [[0, 0], [0, 1], [1, 0]] }),
      /UV orientation/u,
    );
    assert.throws(
      () => createRecoveryChartPhysicalJet({ ...input, pointsMm: [[10, 20, 30], [12, 20, 30], [13, 20, 30]] }),
      /tangent frame is unresolved/u,
    );
  });
});
