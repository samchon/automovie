import type { IAutoMovieRecoveryChartFit } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryChartFit } from "./prepareRecoveryChartFit";

describe("prepareRecoveryChartFit", (): void => {
  // One bicubic patch whose sixteen controls all share control 0, observed once.
  const sample: IAutoMovieRecoveryChartFit.IInput = {
    controls: [[1, 2, 3]],
    patches: [{ id: "patch.0", controlIds: new Array<number>(16).fill(0), parameterBounds: [0.2, 0.6, 0.3, 0.9] }],
    observations: [{ patch: 0, u: 0.25, v: 0.75, pointMm: [1, 2, 3], weight: 1 }],
    enclosureMm: { lower: [0, 0, 0], upper: [3, 4, 5] },
    toleranceMm: 0.01,
    gradientTolerance: 1e-9,
    maxIterations: 6,
  };

  test("leaves no unknown for a fixed control and one for a free control", (): void => {
    assert.equal(prepareRecoveryChartFit(sample).unknowns, 0);
    const free = prepareRecoveryChartFit({ ...sample, controls: [null] });
    assert.equal(free.unknowns, 1);
    assert.equal(free.totalWeight, 1);
    assert.deepEqual([free.lower, free.upper], [[0, 0, 0], [3, 4, 5]]);
  });

  test("evaluates the cubic Bernstein basis for patch rows", (): void => {
    const prepared = prepareRecoveryChartFit(sample);
    assert.deepEqual(prepared.basis(0.5), [1 / 8, 3 / 8, 3 / 8, 1 / 8]);
  });

  test("refuses a fixed control outside the enclosure, a short patch and reversed bounds", (): void => {
    assert.throws(() => prepareRecoveryChartFit({ ...sample, controls: [[9, 2, 3]] }), /lie in the declared enclosure/u);
    assert.throws(
      () => prepareRecoveryChartFit({ ...sample, patches: [{ ...sample.patches[0], controlIds: [0, 0, 0] }] }),
      /sixteen valid control identities/u,
    );
    assert.throws(
      () => prepareRecoveryChartFit({ ...sample, patches: [{ ...sample.patches[0], parameterBounds: [0.6, 0.2, 0.3, 0.9] }] }),
      /ordered normalized U and V intervals/u,
    );
    assert.throws(() => prepareRecoveryChartFit({ ...sample, observations: [] }), /positive fit budgets are required/u);
    const [observation] = sample.observations;
    assert.throws(
      () => prepareRecoveryChartFit({ ...sample, observations: [{ ...observation, pointMm: [9, 2, 3] }] }),
      /point correspondences are required/u,
    );
  });
});
