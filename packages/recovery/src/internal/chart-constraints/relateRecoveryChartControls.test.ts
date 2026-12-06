import type { IAutoMovieRecoveryChartControlRelations } from "@automovie/interface";
import { throwsError } from "../../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { relateRecoveryChartControls } from "./relateRecoveryChartControls";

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


test("eliminates signed and cancelling fixed terms in original registry order", (): void => {
  const related = relateRecoveryChartControls(affine);
  assert.deepStrictEqual(
    related.independent,
    [1],
    "affine independent registry follows original IDs",
  );
  assert.deepStrictEqual(
    related.expressions[2],
    {
      constant: [2, 4, 6],
      terms: [{ id: 1, weight: -1 }],
    },
    "signed affinity folds only the fixed source",
  );
  assert.deepStrictEqual(
    relateRecoveryChartControls({
      ...affine,
      relations: [
        { id: 2, terms: [...affine.relations[0].terms, { id: 1, weight: 1 }] },
      ],
    }).expressions[2],
    { constant: [2, 4, 6], terms: [] },
    "exact zero cancellation keeps the fixed contribution",
  );
  assert.deepStrictEqual(
    relateRecoveryChartControls({ ...affine, relations: [], maxDepth: 0 }).independent,
    [1, 2],
    "zero depth admits an independent registry",
  );
});

test("refuses unknown IDs, zero-weight cycles, overflow and invalid dependency budgets", (): void => {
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
      { fixed: [{ id: 0, pointMm: [Number.MAX_VALUE, 2, 3] }] },
      "folded affine position",
    ],
  ];
  for (const [name, edit, reason] of relationRefusals)
    assert.equal(
      throwsError(() => relateRecoveryChartControls({ ...affine, ...edit }), reason),
      true,
      name,
    );
});
