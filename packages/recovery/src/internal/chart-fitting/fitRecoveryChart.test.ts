import type { IAutoMovieRecoveryChartFit } from "@automovie/interface";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fitRecoveryChart } from "./fitRecoveryChart";

type Fit = IAutoMovieRecoveryChartFit.IInput;
const observation: Fit["observations"][number] = {
  patch: 0,
  u: 0.25,
  v: 0.75,
  pointMm: [1, 2, 3],
  weight: 1,
};
const patch: Fit["patches"][number] = {
  id: "patch.0",
  controlIds: new Array<number>(16).fill(0),
  parameterBounds: [0.2, 0.6, 0.3, 0.9],
};
const sample: Fit = {
  controls: [[1, 2, 3]],
  patches: [patch],
  observations: [observation],
  enclosureMm: { lower: [0, 0, 0], upper: [3, 4, 5] },
  toleranceMm: 0.01,
  gradientTolerance: 1e-9,
  maxIterations: 6,
};


test("fits fixed and independent controls and identifies one unobserved control", (): void => {
  const exact = fitRecoveryChart(sample);
  const free = fitRecoveryChart({ ...sample, controls: [null] });
  assert.equal(
    exact.qualified &&
      free.qualified &&
      nclose(exact.rmsMm, 0) &&
      nclose(free.rmsMm, 0),
    true,
    "constant fixed and free charts both fit exactly",
  );
  const controls = free.controls;
  const expectedControls: readonly (readonly number[])[] = [[1, 2, 3]];
  assert.equal(
    controls.length === expectedControls.length &&
      controls.every((row, at) =>
        row.length === expectedControls[at].length &&
        row.every((value, column) =>
          nclose(value, expectedControls[at][column], 0),
        ),
      ),
    true,
    "joint fit returns the constant physical control",
  );
  const unseenFit = fitRecoveryChart({ ...sample, controls: [null, null] });
  assert.equal(
    !unseenFit.qualified &&
      unseenFit.unsupportedControls === 1 &&
      Number.isFinite(unseenFit.rmsMm),
    true,
    "insufficient observed rank remains an unqualified fit",
  );
});

test("reports validation witnesses in global coordinates without adding their error to the objective", (): void => {
  const checked = fitRecoveryChart({
    ...sample,
    validation: [{ ...observation, pointMm: [4, 2, 3] }],
  });
  assert.equal(
    !checked.qualified &&
      nclose(checked.maximumMm, 3) &&
      nclose(checked.rmsMm, 0),
    true,
    "outside-enclosure check contributes to maximum but stays outside objective",
  );
  assert.deepStrictEqual(
    checked.maximumWitness?.leafBounds,
    patch.parameterBounds,
    "witness preserves [uMin, uMax, vMin, vMax]",
  );
  assert.equal(
    !!checked.maximumWitness?.globalUV &&
      nclose(checked.maximumWitness.globalUV[0], 0.3) &&
      nclose(checked.maximumWitness.globalUV[1], 0.75),
    true,
    "witness converts each local axis against its corresponding bounds",
  );
});

test("refuses invalid registered controls, observations, budgets and chart patches", (): void => {
  const fitRefusals: [string, Partial<Fit>, string][] = [
    ["zero fit tolerance", { toleranceMm: 0 }, "positive fit budgets"],
    [
      "zero fit gradient tolerance",
      { gradientTolerance: 0 },
      "positive fit budgets",
    ],
    ["zero fit cap", { maxIterations: 0 }, "positive fit budgets"],
    [
      "reversed fit enclosure",
      { enclosureMm: { ...sample.enclosureMm, lower: [9, 0, 0] } },
      "ordered constrained chart",
    ],
    [
      "fixed control outside the enclosure",
      { controls: [[-1, 2, 3]] },
      "Fixed curve controls",
    ],
    [
      "zero fit weight",
      { observations: [{ ...observation, weight: 0 }] },
      "Chart-local point",
    ],
    [
      "outside fit observation patch",
      { observations: [{ ...observation, patch: 1 }] },
      "Chart-local point",
    ],
    [
      "outside fit U",
      { observations: [{ ...observation, u: 2 }] },
      "Chart-local point",
    ],
    [
      "outside validation V",
      { validation: [{ ...observation, v: 2 }] },
      "validation correspondences",
    ],
    [
      "outside patch control ID",
      {
        patches: [
          { ...patch, controlIds: [...patch.controlIds.slice(0, 15), 9] },
        ],
      },
      "sixteen valid control identities",
    ],
    [
      "reversed patch bounds",
      { patches: [{ ...patch, parameterBounds: [0.6, 0.2, 0.3, 0.9] }] },
      "ordered normalized U and V",
    ],
    [
      "zero row work cap",
      { relationBudget: { maxTerms: 1, maxDepth: 0, maxRowTerms: 0 } },
      "observation-stencil budget",
    ],
  ];
  for (const [name, edit, reason] of fitRefusals)
    assert.equal(
      throwsError(() => fitRecoveryChart({ ...sample, ...edit }), reason),
      true,
      name,
    );
});
