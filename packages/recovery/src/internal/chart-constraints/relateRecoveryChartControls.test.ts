import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRecoveryChartControlRelations } from "@automovie/interface";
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
};

function relate(input: Relations): IAutoMovieRecoveryChartControlRelations.IResult {
  const result = relateRecoveryChartControls(input);
  assert.ok(result.success);
  return result.value;
}

test("eliminates signed and cancelling fixed terms in original registry order", (): void => {
  const related = relate(affine);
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
    relate({
      ...affine,
      relations: [
        { id: 2, terms: [...affine.relations[0].terms, { id: 1, weight: 1 }] },
      ],
    }).expressions[2],
    { constant: [2, 4, 6], terms: [] },
    "exact zero cancellation keeps the fixed contribution",
  );
  assert.deepStrictEqual(
    relate({ ...affine, relations: [] }).independent,
    [1, 2],
    "a registry without relations is independent",
  );
});

test("flattens a chain of any length and an expression of any number of terms", (): void => {
  const length: number = 300;
  // Control k + 1 is control k plus one fresh control, so the last holds all.
  const chained = relate({
    controls: 2 * length + 1,
    fixed: [],
    relations: Array.from({ length }, (_, k) => ({
      id: length + 1 + k,
      terms: [
        { id: k === 0 ? 0 : length + k, weight: 1 },
        { id: k + 1, weight: 2 },
      ],
    })),
  });
  assert.equal(chained.maximumDepth, length);
  assert.equal(chained.maximumTerms, length + 1);
  assert.deepEqual(
    chained.expressions[2 * length]!.terms,
    Array.from({ length: length + 1 }, (_, id) => ({ id, weight: id === 0 ? 1 : 2 })),
  );
});

test("refuses unknown IDs, zero-weight cycles and overflow", (): void => {
  const relationRefusals: [string, Partial<Relations>, string][] = [
    ["negative registry count", { controls: -1 }, "representable control count"],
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
  for (const [name, edit, reason] of relationRefusals) {
    const result = relateRecoveryChartControls({ ...affine, ...edit });
    assert.ok(!result.success, name);
    assert.equal(result.value, null, name);
    assert.ok(result.errors[0]?.reason.includes(reason), name);
  }
});
