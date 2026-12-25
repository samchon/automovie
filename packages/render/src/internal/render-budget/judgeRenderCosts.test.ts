import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRenderCost } from "../../renderBudgetPreflight/IAutoMovieRenderCost";
import { appendCostFindings } from "./appendCostFindings";
import { judgeRenderCosts } from "./judgeRenderCosts";

function triangles(value: number | null): IAutoMovieRenderCost[] {
  return [
    {
      name: "triangles",
      unit: "count",
      value,
      owners: [
        { name: "bolt", value: 10 },
        { name: "crate", value: 100 },
        { name: "nut", value: 10 },
      ],
    },
  ];
}

describe("judgeRenderCosts", (): void => {
  test("holds an inclusive limit and names the largest owners of what is over", (): void => {
    const [inside] = judgeRenderCosts([triangles(120)], [{ cost: "triangles", maximum: 120 }]).value;
    assert.equal(inside!.verdict, "inside");
    assert.deepEqual(inside!.owners, []);
    const [over] = judgeRenderCosts([triangles(120)], [{ cost: "triangles", maximum: 100 }]).value;
    assert.equal(over!.verdict, "over");
    assert.equal(over!.value, 120);
    assert.deepEqual(over!.owners, [{ name: "crate", value: 100 }]);
  });

  test("judges a share of the pictures and never takes a missing value for a kept limit", (): void => {
    const pictures: IAutoMovieRenderCost[][] = [90, 300, 80, 100].map(triangles);
    const limit = { cost: "triangles", maximum: 100 };
    assert.equal(judgeRenderCosts(pictures, [{ ...limit, share: 0.75 }]).value[0]!.verdict, "inside");
    assert.equal(judgeRenderCosts(pictures, [limit]).value[0]!.verdict, "over");
    const [missing] = judgeRenderCosts([...pictures, triangles(null)], [limit]).value;
    assert.equal(missing!.verdict, "not measured");
    assert.equal(missing!.value, null);
  });

  test("judges a cost of the host's own and tells an unknown name with the known ones", (): void => {
    const pictures: IAutoMovieRenderCost[][] = [[...triangles(1), { name: "rays", unit: "count", value: 7 }]];
    const judged = judgeRenderCosts(pictures, [
      { cost: "trianglez", maximum: 1 },
      { cost: "rays", maximum: 6 },
    ]);
    assert.ok(!judged.success);
    assert.equal(judged.errors.length, 1);
    assert.match(judged.errors[0]!.expected, /triangles, rays/u);
    assert.deepEqual(
      judged.value.map(({ cost, verdict }) => [cost, verdict]),
      [["rays", "over"], ["triangles", "without a limit"]],
    );
  });

  test("tells what is over beside the findings of the sample", (): void => {
    const told = appendCostFindings(undefined, "film", { filmTime: 2 }, [triangles(120)], [
      { cost: "triangles", maximum: 100, blocks: true },
      { cost: "tris", maximum: 1 },
    ]);
    assert.equal(told.scope, "film");
    assert.deepEqual(
      told.findings.map(({ code, category }) => [code, category]),
      [["over-limit", "error"], ["unknown-cost", "warning"]],
    );
    assert.match(told.findings[0]!.message, /crate 100/u);
    const [row] = appendCostFindings(undefined, "film", { filmTime: 2 }, [triangles(null)], [
      { cost: "triangles", maximum: 100 },
    ]).coverage;
    assert.equal(row!.success, false);
  });
});
