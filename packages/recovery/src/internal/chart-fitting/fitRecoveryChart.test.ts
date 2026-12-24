import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRecoveryChartFit } from "@automovie/interface";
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

function fit(input: Fit): IAutoMovieRecoveryChartFit.IResult {
  const result = fitRecoveryChart(input);
  assert.ok(result.success);
  return result.value;
}

test("fits fixed and independent controls and identifies one unobserved control", (): void => {
  const exact = fit(sample);
  const free = fit({ ...sample, controls: [null] });
  assert.equal(
    exact.qualified &&
      free.qualified &&
      nclose(exact.rmsMm, 0, 1e-6) &&
      nclose(free.rmsMm, 0, 1e-6),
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
  const unseenFit = fit({ ...sample, controls: [null, null] });
  assert.equal(
    !unseenFit.qualified &&
      unseenFit.unsupportedControls === 1 &&
      unseenFit.observationRank === 1 &&
      unseenFit.unresolvedControls.join() === "1" &&
      nclose(unseenFit.rmsMm, 0, 1e-6),
    true,
    "insufficient observed rank remains an unqualified fit while fitting the observed control exactly",
  );
});

/** A square of patches that share their border controls, without one patch's data. */
function grid(size: number, blind: number | null): Fit {
  const width: number = 3 * size + 1;
  const observations: Fit["observations"][number][] = [];
  const patches: Fit["patches"][number][] = Array.from({ length: size * size }, (_, at) => {
    const row: number = Math.floor(at / size),
      column: number = at % size;
    if (at !== blind)
      for (let i: number = 0; i < 25; i++) {
        const u: number = ((i % 5) + 0.5) / 5,
          v: number = (Math.floor(i / 5) + 0.5) / 5;
        // The bilinear map has its controls at the thirds of each patch.
        observations.push({ patch: at, u, v, pointMm: [column + u, row + v, 0], weight: 1 });
      }
    return {
      controlIds: Array.from(
        { length: 16 },
        (_, k) => (3 * row + Math.floor(k / 4)) * width + 3 * column + (k % 4),
      ),
    };
  });
  return {
    controls: Array.from({ length: width * width }, () => null),
    patches,
    observations,
    enclosureMm: { lower: [-size, -size, -1], upper: [2 * size, 2 * size, 1] },
    toleranceMm: 0.01,
    gradientTolerance: 1e-9,
    maxIterations: 20000,
  };
}

test("qualifies a chart of any number of controls whose rank is full", (): void => {
  const large = fit(grid(9, null));
  assert.equal(large.unknownControls, 28 * 28);
  assert.equal(large.observationRank, large.unknownControls);
  assert.equal(large.dataRowRank, large.unknownControls);
  assert.deepEqual(large.unresolvedControls, []);
  assert.ok(large.conditionRatio > large.rankTolerance);
  assert.ok(large.qualified, large.diagnostics.join("; "));
});

test("names the inner controls of the one patch without observations", (): void => {
  const blind = fit(grid(9, 10));
  // Patch 10 stands in row 1, column 1. Its border belongs to its neighbours.
  const inner: number[] = [4, 5].flatMap((row) => [4, 5].map((column) => 28 * row + column));
  assert.equal(blind.qualified, false);
  assert.equal(blind.observationRank, blind.unknownControls - 4);
  assert.deepEqual(blind.unresolvedControls, inner);
});

test("derives the solver's threshold from the position tolerance", (): void => {
  for (const toleranceMm of [1e-1, 1e-3, 1e-5]) {
    const input: Fit = { ...grid(3, null), toleranceMm, gradientTolerance: undefined };
    const derived = fit(input);
    assert.ok(derived.qualified, derived.diagnostics.join("; "));
    assert.ok(derived.projectedGradient <= derived.gradientTolerance);
    // The data lie on a bicubic surface, so the whole error is the solver's.
    assert.ok(derived.rmsMm <= toleranceMm, String(derived.rmsMm));
  }
});

test("reports validation witnesses in global coordinates without adding their error to the objective", (): void => {
  const checked = fit({
    ...sample,
    validation: [{ ...observation, pointMm: [4, 2, 3] }],
  });
  assert.equal(
    !checked.qualified &&
      nclose(checked.maximumMm, 3, 1e-6) &&
      nclose(checked.rmsMm, 0, 1e-6),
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
      nclose(checked.maximumWitness.globalUV[0], 0.3, 1e-6) &&
      nclose(checked.maximumWitness.globalUV[1], 0.75, 1e-6),
    true,
    "witness converts each local axis against its corresponding bounds",
  );
});

test("fits with an assumed policy where the given one has no meaning", (): void => {
  const cases: [Partial<Fit>, string][] = [
    [{ toleranceMm: 0 }, "$input.toleranceMm"],
    [{ gradientTolerance: 0 }, "$input.gradientTolerance"],
    [{ maxIterations: 0 }, "$input.maxIterations"],
  ];
  for (const [edit, path] of cases) {
    const result = fitRecoveryChart({ ...sample, ...edit });
    assert.ok(!result.success && result.value !== null, path);
    assert.ok(result.value.qualified, path);
    assert.deepEqual(result.errors.map((finding) => finding.path), [path]);
  }
});

test("refuses invalid registered controls, observations and chart patches", (): void => {
  const fitRefusals: [string, Partial<Fit>, string][] = [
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
  ];
  for (const [name, edit, reason] of fitRefusals) {
    const result = fitRecoveryChart({ ...sample, ...edit });
    assert.ok(!result.success, name);
    assert.equal(result.value, null, name);
    assert.ok(result.errors[0]?.reason.includes(reason), name);
  }
});

test("preserves the original affine term when a chart relation is cyclic", (): void => {
  const result = fitRecoveryChart({
    ...sample,
    controls: [null],
    relations: [{ id: 0, terms: [{ id: 0, weight: 1 }] }],
  });
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.equal(result.errors[0]?.path, "$input.relations[0].terms[0].id");
  assert.equal(result.errors[0]?.value, 0);
  assert.match(result.errors[0]!.reason, /dependency cycle/);
});
