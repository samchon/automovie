import type {
  IAutoMovieRecoveryChartBoxSolve,
  IAutoMovieRecoveryChartControlRelations,
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartFitRows,
  IAutoMovieRecoveryChartMap,
} from "@automovie/interface";
import {
  AutoMovieRecoveryChartFit,
  AutoMovieRecoveryChartMap,
  AutoMovieRecoveryObservation,
} from "@automovie/recovery";
import { TestValidator } from "@nestia/e2e";

import { nclose, throwsError } from "../../internal/predicates";

/**
 * Verify numeric admission for chart boxes, harmonic maps, fitted charts, row
 * streams and affine relations. A legal low work cap retains a measured result.
 * Out-of-domain values throw at their owning boundary.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the numerical entry points, legal incomplete results and refusal boundaries, including a valid prefix of a derivative stream.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public entry points with bounded work, out-of-domain controls, improper indices, and a zero-weight dependency cycle. Checks the computed values and exact refusal locations.
 * @evidence contracts/development/testing.md#independent-expectations The identity Gram has minimizer one and objective minus one half. The free chart vertices solve to two and three fifths. The constant fit is three millimetres from x=4. At the chart origin, the cubic position uses coefficient zero and each directional stencil is the edge difference times three. The declared affine law is twice the fixed point minus the original free control.
 */
export function test_recovery_observation_chart_numeric_admission(): void {
  type Box = IAutoMovieRecoveryChartBoxSolve.IInput;
  const box: Box = {
    hessian: [[[0, 1]]],
    rhs: [1, 0, 0],
    lower: [0, -1, -1],
    upper: [2, 1, 1],
    gradientTolerance: 0,
    maxIterations: 4,
  };
  const solve = AutoMovieRecoveryObservation.solveChartBox;
  const converged = solve(box);
  TestValidator.equals(
    "identity Gram minimizer",
    [...converged.values],
    [1, 0, 0],
  );
  TestValidator.equals(
    "identity Gram diagnostics",
    [converged.iterations, converged.objective, converged.projectedGradient],
    [1, -0.5, 0],
  );
  const coupled: Box = {
    ...box,
    hessian: [
      [
        [0, 2],
        [1, 1],
      ],
      [
        [0, 1],
        [1, 2],
      ],
    ],
    rhs: [1, 0, 0, 0, 0, 0],
    maxIterations: 1,
  };
  const limitedBox = solve(coupled);
  TestValidator.predicate(
    "one coupled proposal leaves a positive projected gradient",
    limitedBox.iterations === 1 &&
      nclose(limitedBox.values[0]!, 1 / 3) &&
      nclose(limitedBox.projectedGradient, 1 / 3) &&
      nclose(limitedBox.objective, -2 / 9),
  );
  const extreme = Number.MAX_VALUE;
  const unseen = solve({
    ...box,
    hessian: [[]],
    rhs: [0, 0, 0],
    lower: [-extreme, -1, -1],
    upper: [extreme, 1, 1],
    initialValues: [-extreme, 0, 0],
  });
  TestValidator.equals(
    "unseen finite warm start stays unchanged",
    [...unseen.values, unseen.iterations, unseen.projectedGradient],
    [-extreme, 0, 0, 0, 0],
  );
  TestValidator.equals(
    "empty box has no coordinates",
    [...solve({ ...box, hessian: [], rhs: [] }).values],
    [],
  );
  const boxRefusals: [string, Partial<Box>, string][] = [
    ["zero cap", { maxIterations: 0 }, "budgets"],
    ["negative gradient tolerance", { gradientTolerance: -1 }, "budgets"],
    ["reversed endpoints", { lower: [3, -1, -1] }, "endpoints"],
    ["short RHS", { rhs: [1, 0] }, "budgets"],
    [
      "infeasible warm start",
      { initialValues: [3, 0, 0] },
      "feasible original",
    ],
    ["outside Gram column", { hessian: [[[1, 1]]] }, "Sparse Gram"],
  ];
  for (const [name, edit, reason] of boxRefusals)
    TestValidator.predicate(
      name,
      throwsError(() => solve({ ...box, ...edit }), reason),
    );

  const square: IAutoMovieRecoveryChartMap.IInput = {
    vertices: 6,
    triangles: [
      [0, 1, 4],
      [0, 4, 3],
      [3, 4, 5],
      [3, 5, 2],
      [4, 1, 5],
      [1, 2, 5],
    ],
    fixed: [
      { vertex: 0, u: 0, v: 0 },
      { vertex: 1, u: 1, v: 0 },
      { vertex: 2, u: 1, v: 1 },
      { vertex: 3, u: 0, v: 1 },
    ],
    tolerance: 1e-12,
    maxIterations: 10,
  };
  const parameterize = AutoMovieRecoveryChartMap.parameterize;
  const harmonic = parameterize(square);
  TestValidator.predicate(
    "free UVs solve the coupled original Laplacian",
    harmonic.qualified &&
      harmonic.residual <= square.tolerance &&
      harmonic.parameters[4]!.every((value) => nclose(value, 2 / 5)) &&
      harmonic.parameters[5]!.every((value) => nclose(value, 3 / 5)),
  );
  TestValidator.equals(
    "source-order anchor coordinates",
    harmonic.parameters.slice(0, 4),
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  );
  const limitedMap = parameterize({ ...square, maxIterations: 1 });
  TestValidator.equals(
    "map budget counts by axis",
    limitedMap.iterations,
    [1, 1],
  );
  TestValidator.predicate(
    "one map step retains valid coordinates with unresolved equations",
    !limitedMap.qualified &&
      nclose(limitedMap.residual, 3 / 8) &&
      limitedMap.failedTriangles.length === 0,
  );
  const reversed = parameterize({
    ...square,
    triangles: square.triangles.map(([a, b, c]): [number, number, number] => [
      a,
      c,
      b,
    ]),
  });
  TestValidator.equals(
    "reversed map keeps original failed triangle addresses",
    reversed.failedTriangles,
    [0, 1, 2, 3, 4, 5],
  );
  TestValidator.equals(
    "reversed map remains an unqualified result",
    reversed.qualified,
    false,
  );
  const mapRefusals: [
    string,
    Partial<IAutoMovieRecoveryChartMap.IInput>,
    string,
  ][] = [
    ["two vertices", { vertices: 2 }, "parameterization budgets"],
    ["zero map cap", { maxIterations: 0 }, "parameterization budgets"],
    ["zero map tolerance", { tolerance: 0 }, "parameterization budgets"],
    [
      "outside triangle address",
      { triangles: [[0, 1, 6]] },
      "triangle addresses are invalid",
    ],
    [
      "repeated triangle address",
      { triangles: [[0, 1, 1]] },
      "three distinct addresses",
    ],
    [
      "outside anchor address",
      { fixed: [{ vertex: 6, u: 0, v: 0 }] },
      "unit-square fixed chart coordinates",
    ],
    [
      "anchor outside the unit square",
      { fixed: [{ vertex: 0, u: 2, v: 0 }] },
      "unit-square fixed chart coordinates",
    ],
    ["missing connected anchor", { fixed: [] }, "fixed boundary or guide"],
  ];
  for (const [name, edit, reason] of mapRefusals)
    TestValidator.predicate(
      name,
      throwsError(() => parameterize({ ...square, ...edit }), reason),
    );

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
  const fit = AutoMovieRecoveryChartFit.fit;
  const exact = fit(sample);
  const free = fit({ ...sample, controls: [null] });
  TestValidator.predicate(
    "constant fixed and free charts both fit exactly",
    exact.qualified &&
      free.qualified &&
      nclose(exact.rmsMm, 0) &&
      nclose(free.rmsMm, 0),
  );
  TestValidator.equals(
    "joint fit returns the constant physical control",
    free.controls,
    [[1, 2, 3]],
  );
  const unseenFit = fit({ ...sample, controls: [null, null] });
  TestValidator.predicate(
    "insufficient observed rank remains an unqualified fit",
    !unseenFit.qualified &&
      unseenFit.unsupportedControls === 1 &&
      Number.isFinite(unseenFit.rmsMm),
  );
  const checked = fit({
    ...sample,
    validation: [{ ...observation, pointMm: [4, 2, 3] }],
  });
  TestValidator.predicate(
    "outside-enclosure check contributes to maximum but stays outside objective",
    !checked.qualified &&
      nclose(checked.maximumMm, 3) &&
      nclose(checked.rmsMm, 0),
  );
  TestValidator.equals(
    "witness preserves [uMin, uMax, vMin, vMax]",
    checked.maximumWitness?.leafBounds,
    patch.parameterBounds,
  );
  TestValidator.predicate(
    "witness converts each local axis against its corresponding bounds",
    !!checked.maximumWitness?.globalUV &&
      nclose(checked.maximumWitness.globalUV[0], 0.3) &&
      nclose(checked.maximumWitness.globalUV[1], 0.75),
  );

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
    TestValidator.predicate(
      name,
      throwsError(() => fit({ ...sample, ...edit }), reason),
    );

  type Row = IAutoMovieRecoveryChartFitRows.ISample;
  const corner: Row = { u: 0, v: 0, pointMm: [1, 2, 3] };
  const tangent: NonNullable<Row["physicalJet"]> = {
    directions: [
      { du: 1, dv: 0, targetMm: [1, 0, 0] },
      { du: 0, dv: 1, targetMm: [0, 1, 0] },
    ],
  };
  const stream = AutoMovieRecoveryObservation.streamChartFitRows;
  const rows = [...stream({ ...corner, physicalJet: tangent })];
  TestValidator.equals(
    "corner stencil emits one position then two signed derivatives",
    rows.map((row) => [row.kind, row.coefficients.slice(0, 5), row.mass]),
    [
      ["position", [1, 0, 0, 0, 0], 1],
      ["physical-gradient", [-3, 3, 0, 0, 0], 0],
      ["physical-gradient", [-3, 0, 0, 0, 3], 0],
    ],
  );
  const badDerivatives: [
    string,
    NonNullable<Row["physicalJet"]>["directions"][number],
    string,
  ][] = [["zero operator", { ...tangent.directions[1]!, dv: 0 }, "Nonzero"]];
  for (const [name, bad, reason] of badDerivatives) {
    const pending = stream({
      ...corner,
      physicalJet: { directions: [tangent.directions[0]!, bad] },
    });
    TestValidator.equals(
      name + " retains the validated prefix",
      [pending.next().value, pending.next().value],
      rows.slice(0, 2),
    );
    TestValidator.predicate(
      name + " refuses the invalid row",
      throwsError(() => pending.next(), reason),
    );
  }

  type Relations = IAutoMovieRecoveryChartControlRelations.IInput;
  const affine: Relations = {
    controls: 3,
    fixed: [{ id: 0, pointMm: [1, 2, 3] }],
    relations: [
      {
        id: 2,
        terms: [
          { id: 0, weight: 2 },
          { id: 1, weight: -1 },
        ],
      },
    ],
    maxTerms: 2,
    maxDepth: 1,
  };
  const relate = AutoMovieRecoveryObservation.relateChartControls;
  const related = relate(affine);
  TestValidator.equals(
    "affine independent registry follows original IDs",
    related.independent,
    [1],
  );
  TestValidator.equals(
    "signed affinity folds only the fixed source",
    related.expressions[2],
    {
      constant: [2, 4, 6],
      terms: [{ id: 1, weight: -1 }],
    },
  );
  TestValidator.equals(
    "exact zero cancellation keeps the fixed contribution",
    relate({
      ...affine,
      relations: [
        { id: 2, terms: [...affine.relations[0]!.terms, { id: 1, weight: 1 }] },
      ],
    }).expressions[2],
    { constant: [2, 4, 6], terms: [] },
  );
  TestValidator.equals(
    "zero depth admits an independent registry",
    relate({ ...affine, relations: [], maxDepth: 0 }).independent,
    [1, 2],
  );
  const relationRefusals: [string, Partial<Relations>, string][] = [
    ["negative registry count", { controls: -1 }, "sparse/depth budgets"],
    ["zero term cap", { maxTerms: 0 }, "sparse/depth budgets"],
    ["negative depth cap", { maxDepth: -1 }, "sparse/depth budgets"],
    [
      "outside fixed ID",
      { fixed: [{ id: 3, pointMm: [1, 2, 3] }] },
      "Fixed controls",
    ],
    [
      "outside dependent ID",
      { relations: [{ id: 3, terms: [] }] },
      "valid affine relation",
    ],
    [
      "outside term ID",
      { relations: [{ id: 2, terms: [{ id: 3, weight: 0 }] }] },
      "valid original control IDs",
    ],
    [
      "zero-weight cycle",
      { relations: [{ id: 2, terms: [{ id: 2, weight: 0 }] }] },
      "dependency cycle",
    ],
    [
      "folded physical overflow",
      { fixed: [{ id: 0, pointMm: [extreme, 2, 3] }] },
      "folded affine position",
    ],
  ];
  for (const [name, edit, reason] of relationRefusals)
    TestValidator.predicate(
      name,
      throwsError(() => relate({ ...affine, ...edit }), reason),
    );
}
