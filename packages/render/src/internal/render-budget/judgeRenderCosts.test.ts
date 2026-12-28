import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRenderBudgetPreflight } from "../../renderBudgetPreflight/AutoMovieRenderBudgetPreflight";
import type { IAutoMovieRenderCost } from "../../renderBudgetPreflight/IAutoMovieRenderCost";
import { AutoMovieRenderInspectionMarks } from "../../scene/inspection/AutoMovieRenderInspectionMarks";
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
  test("reduces every threshold independently across adjacent pictures", (): void => {
    const limits = [
      { cost: "triangles", maximum: 5 },
      { cost: "triangles", maximum: 10, blocks: true },
    ];
    const report = (value: number | null, frame: number) =>
      AutoMovieRenderBudgetPreflight.tellCosts(
        undefined, "film", { filmTime: frame / 24, outputFrame: frame },
        [triangles(value)], limits,
      );
    const packets = [report(12, 0), report(13, 1), report(4, 2), report(null, 3)];
    const audit = AutoMovieRenderInspectionMarks.reduceEpisodes(packets, 4);
    assert.deepEqual(audit.episodes.map(({ first, samples }) =>
      [first.finding.category, samples]), [["warning", 2], ["error", 2]]);
    const keys = packets[0]!.coverage.map(({ key }) => key);
    assert.equal(new Set(keys).size, 2);
    for (const packet of packets)
      assert.deepEqual(packet.coverage.map(({ key }) => key), keys);
    assert.deepEqual(packets[2]!.coverage.map(({ success }) => success), [true, true]);
    assert.deepEqual(packets[3]!.coverage.map(({ success }) => success), [false, false]);
    assert.deepEqual(packets[0]!.findings.map(({ key }) => key), keys);
  });

  test("keeps host names and unknown paths distinct when appending another budget", (): void => {
    const name = "$input.limits[1].cost";
    const literal = '["triangles",2]';
    const costs = [[...triangles(12), { name, value: 2, unit: "count" },
      { name: literal, value: 1, unit: "count" }]];
    const base = appendCostFindings(undefined, "film", { filmTime: 0 }, costs,
      [{ cost: "triangles", maximum: 8 }]);
    assert.equal(base.coverage[0]!.key, "triangles");
    const packet = appendCostFindings(base, "film", base.time, costs, [
      { cost: name, maximum: 1 }, { cost: "missing", maximum: 4 },
      { cost: "triangles", maximum: 5 }, { cost: literal, maximum: 1 },
    ]);
    assert.equal(packet.coverage[3]!.key, literal);
    assert.equal(packet.findings[3]!.key, name);
    assert.equal(AutoMovieRenderInspectionMarks.reduceEpisodes([packet]).coverage.length, 5);
  });

  test("ranks a row once and omits unrelated values only from reports", (): void => {
    for (const n of [8, 16]) {
      let reads = 0;
      let other = 0;
      const pictures = Array.from({ length: n }, (_, i) => [
        { name: "cost", unit: "old", value: null },
        {
          name: "cost", unit: "count",
          get value(): number { ++reads; return 10; },
          owners: [{ name: String(i), value: 10 }],
        },
        { name: "unused", unit: "count", get value(): number { ++other; return i; } },
      ]);
      const limits = pictures.map((_, i) => ({ cost: "cost", share: (i + 1) / n, maximum: 9 }));
      const result = judgeRenderCosts(pictures, limits);
      assert.deepEqual(result.value.slice(0, n).map(({ owners, unit }) =>
        [owners[0]!.name, unit]), limits.map((_, i) => [String(i), "count"]));
      assert.equal(result.value[n]!.value, n - 1);
      assert.equal(reads, n);
      assert.equal(other, n);
      appendCostFindings(undefined, "film", { filmTime: 0 }, pictures, limits);
      assert.equal(reads, 2 * n);
      assert.equal(other, n);
    }
  });

  test("does not expand sparse measurements into a square of missing values", (): void => {
    for (const n of [8, 16]) {
      let visits = 0;
      const pictures = new Proxy(Array.from({ length: n }, (_, i) =>
        [{ name: String(i), unit: "count", value: 0 }]), {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++visits;
          return Reflect.get(target, key, receiver);
        },
      });
      const result = judgeRenderCosts(pictures, []);
      assert.deepEqual(result.value.map(({ verdict }) => verdict),
        Array.from({ length: n }, () => "not measured"));
      assert.equal(visits, n);
    }
  });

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
