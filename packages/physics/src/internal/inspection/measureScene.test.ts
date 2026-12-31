import type { IAutoMovieSceneCollision, IAutoMovieSubjectBox } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureScene } from "./measureScene";

const zero = { x: 0, y: 0, z: 0 };
/** Metres that every request states. */
const tolerance: number = 1e-4;

function part(id: string, x: number): IAutoMovieSceneCollision.IPart {
  const pose = { position: zero, rotation: { ...zero, w: 1 } };
  return { id, geometry: { kind: "shape", basis: "displayed", collider: {
    body: id, link: "root", pose: { ...pose, position: { ...zero, x } },
    shape: { kind: "sphere", radius: 1, transform: pose, material: "rigid", id },
  } } };
}

function envelope(
  id: string,
  min: readonly [number, number, number],
  max: readonly [number, number, number],
  group?: IAutoMovieSceneCollision.IGroup,
  region?: string,
): IAutoMovieSceneCollision.IPart {
  return {
    id,
    ...(group === undefined ? {} : { group }),
    ...(region === undefined ? {} : { region }),
    geometry: {
      kind: "envelope",
      bounds: {
        min: { x: min[0], y: min[1], z: min[2] },
        max: { x: max[0], y: max[1], z: max[2] },
      },
    },
  };
}

/** Independent O(N^2) oracle for envelope pairs that are at most the tolerance apart. */
function bruteEnvelopePairs(
  parts: readonly IAutoMovieSceneCollision.IPart[],
  exclusions?: ReadonlyMap<string, ReadonlySet<string>>,
): [string, string][] {
  const pairs: [string, string][] = [];
  for (let i: number = 0; i < parts.length; ++i) {
    const a: IAutoMovieSceneCollision.IPart = parts[i]!;
    if (a.geometry?.kind !== "envelope") continue;
    for (let j: number = i + 1; j < parts.length; ++j) {
      const b: IAutoMovieSceneCollision.IPart = parts[j]!;
      if (b.geometry?.kind !== "envelope") continue;
      if (a.group && b.group && a.group.kind === b.group.kind && a.group.id === b.group.id) continue;
      const [first, second] = a.id < b.id ? [a.id, b.id] : [b.id, a.id];
      if (exclusions?.get(first)?.has(second) || exclusions?.get(second)?.has(first)) continue;
      const ab: IAutoMovieSubjectBox = a.geometry.bounds;
      const bb: IAutoMovieSubjectBox = b.geometry.bounds;
      if (
        ab.min.x <= bb.max.x + tolerance && bb.min.x <= ab.max.x + tolerance &&
        ab.min.y <= bb.max.y + tolerance && bb.min.y <= ab.max.y + tolerance &&
        ab.min.z <= bb.max.z + tolerance && bb.min.z <= ab.max.z + tolerance
      )
        pairs.push([first, second]);
    }
  }
  pairs.sort(([a1, a2], [b1, b2]) =>
    (a1 < b1 ? -1 : a1 > b1 ? 1 : 0) || (a2 < b2 ? -1 : a2 > b2 ? 1 : 0));
  return pairs;
}

test("budgeted comparisons and ordered witnesses are independent of declaration order", () => {
  const parts = [part("z", 1), part("b", 0.5), part("a", 0)];
  const request = { seconds: 2, tolerance, parts, maxComparisons: 3,allowances: [
    { first: "b", second: "a", startSeconds: 0, endSeconds: 2, endInclusive: true, maxPenetration: 1.5 },
  ] };
  const result = measureScene(request);
  assert.ok(result.budgetExhausted);
  assert.deepEqual(result.findings.map(({ first, second, status }) => [first, second, status]),
    [["a", "b", "permitted"]]);
  assert.deepEqual(measureScene({ ...request, parts: [...parts].reverse() }).compared, result.compared);
  const complete = measureScene({ ...request, maxComparisons: 9 });
  assert.deepEqual(complete.findings.map(({ first, second }) => [first, second]),
    [["a", "b"], ["a", "z"], ["b", "z"]]);
  assert.ok(!complete.budgetExhausted);
});

test("prunes 400 disjoint groups on any axis in linear comparisons and preserves zero-budget honesty", () => {
  for (const axis of [0, 1, 2] as const) {
    const parts: IAutoMovieSceneCollision.IPart[] = Array.from({ length: 400 }, (_: unknown, i: number): IAutoMovieSceneCollision.IPart => {
      const min: [number, number, number] = [0, 0, 0];
      const max: [number, number, number] = [0.5, 0.5, 0.5];
      min[axis] = i * 2;
      max[axis] = i * 2 + 0.5;
      return envelope(`box/${i}`, min, max);
    });
    const result = measureScene({ seconds: 0, tolerance, parts, maxComparisons: 1000 });
    assert.equal(result.budgetExhausted, false);
    assert.deepEqual(result.findings, []);
    assert.equal(result.compared.groups, 399);
    assert.equal(result.compared.parts, 0);

    // Permuted input yields identical comparison counts and findings.
    const reversed = measureScene({ seconds: 0, tolerance, parts: [...parts].reverse(), maxComparisons: 1000 });
    assert.deepEqual(reversed.compared, result.compared);
    assert.equal(reversed.budgetExhausted, false);
  }

  const zeroBudget = measureScene({
    seconds: 0,
    tolerance,
    parts: [envelope("a", [0, 0, 0], [1, 1, 1]), envelope("b", [10, 0, 0], [11, 1, 1])],
    maxComparisons: 0,
  });
  assert.equal(zeroBudget.budgetExhausted, true);
  assert.equal(zeroBudget.compared.groups, 0);
});

test.each([8, 16])("one overlap fits the sweep budget among %i translated groups", (count) => {
  for (const x of [0, 2 ** 54]) {
    const parts = Array.from({ length: count }, (_, i) => part(String(i), x + 12 * Math.max(0, i - 1)));
    // One hit plus at most one stopping comparison for each nonfinal group.
    const request = { seconds: 0, tolerance: 0, parts, refinement: "region" as const, maxComparisons: count + 3 };
    const result = measureScene(request);
    assert.equal(result.budgetExhausted, false);
    assert.ok(result.compared.groups <= count);
    assert.equal(result.compared.regions, 1);
    assert.equal(result.compared.parts, 1);
    assert.equal(result.compared.shapes, 1);
    assert.deepEqual(result.findings.map(({ first, second, separation }) => [first, second, separation]),
      [["0", "1", -2]]);
    assert.deepEqual(measureScene({ ...request, parts: [...parts].reverse() }), result);
  }
});

test("an envelope compares the original tolerance even when half a step is lost", () => {
  const tiny = Number.MIN_VALUE;
  for (const [high, low, limit, hits] of [
    [0, tiny, tiny, 1], [0, 2 * tiny, tiny, 0],
    [0, 3 * tiny, 3 * tiny, 1], [0, 4 * tiny, 3 * tiny, 0],
    [-(2 ** -54), 1, 1, 0], [0, 1, 1, 1], [2 ** -54, 1, 1, 1],
  ] as const) {
    const parts = [envelope("a", [high, 0, 0], [high, 1, 1]), envelope("b", [low, 0, 0], [low, 1, 1])];
    for (const refinement of [undefined, "region"] as const) {
      const report = measureScene({ seconds: 0, tolerance: limit, parts, refinement, maxComparisons: 3 });
      assert.equal(report.budgetExhausted, false);
      assert.equal(report.findings.length, hits);
      assert.equal(report.compared.parts, hits);
      assert.equal(report.compared.shapes, 0);
    }
  }
});

test("keeps the prediction boundary through group, region and part pruning", () => {
  const parts = [part("a", 4.25), part("b", 5.25)];
  for (const entry of parts) {
    assert.ok(entry.geometry?.kind === "shape" && entry.geometry.collider.shape.kind === "sphere");
    entry.geometry.collider.shape.radius = 0.1;
  }
  for (const gap of [0.8, 0.8 - Number.EPSILON]) {
    const report = measureScene({
      seconds: 1, tolerance: gap, maxComparisons: 100, parts, refinement: "region",
    });
    assert.deepEqual(report.findings.map((hit) => hit.separation), gap === 0.8 ? [0.8] : []);
  }
});

test("one gap has one verdict wherever the parts stand and however large they are", () => {
  const boxes = (at: number, size: number, gap: number): IAutoMovieSceneCollision.IPart[] => [
    envelope("a", [at, 0, 0], [at + size, 1, 1]),
    envelope("b", [at + size + gap, 0, 0], [at + size + gap + 1, 1, 1]),
  ];
  for (const at of [0, -1000, 1000])
    for (const size of [0.01, 1, 1000]) {
      const count = (gap: number, tolerance: number): number =>
        measureScene({ seconds: 0, tolerance, parts: boxes(at, size, gap), maxComparisons: 100 }).findings.length;
      const where: string = `${size} metres wide at ${at}`;
      // Both parts bring the tolerance once together, so a gap of one and a half of it is one.
      assert.deepEqual([0.9, 1.1, 1.5].map((share) => count(share * tolerance, tolerance)), [1, 0, 0], where);
      // Nothing is added to what a request states.
      assert.deepEqual([-1e-9, 1e-9].map((gap) => count(gap, 0)), [1, 0], where);
    }
});

test("a depth is a candidate up to the tolerance, which widens no allowance", () => {
  for (const at of [0, 1000]) {
    const status = (depth: number, maxPenetration?: number): readonly string[] =>
      measureScene({
        seconds: 0, tolerance, maxComparisons: 100, parts: [part("a", at), part("b", at + 2 - depth)],
        allowances: maxPenetration === undefined
          ? []
          : [{ first: "a", second: "b", startSeconds: 0, endSeconds: 1, endInclusive: true, maxPenetration }],
      }).findings.map((one) => one.status);
    assert.deepEqual([-1.1, -0.9, 0.9, 1.1].map((share) => status(share * tolerance)),
      [[], ["candidate"], ["candidate"], ["confirmed"]], `at ${at}`);
    // Allowed to be in each other by two tolerances, they are confirmed from there on, not from three.
    assert.deepEqual([1.9, 2.1].map((share) => status(share * tolerance, 2 * tolerance)), [["permitted"], ["confirmed"]], `at ${at}`);
  }
});

test("matches brute-force oracle across multi-group, region, exclusion and shuffled scenes", () => {
  const parts: IAutoMovieSceneCollision.IPart[] = [];
  for (let i: number = 0; i < 60; ++i) {
    const gx: number = ((i * 17) % 7) * 0.9;
    const gy: number = ((i * 23) % 5) * 0.9;
    const gz: number = ((i * 11) % 4) * 0.9;
    const group: IAutoMovieSceneCollision.IGroup | undefined = i < 36
      ? { kind: "rigid-assembly", id: `g${i % 6}` }
      : undefined;
    const region: string | undefined = group ? `r${Math.floor(i / 6) % 3}` : undefined;
    parts.push(envelope(`p${String(i).padStart(2, "0")}`, [gx, gy, gz], [gx + 1.05, gy + 1.05, gz + 1.05], group, region));
  }
  const exclusions: Map<string, Set<string>> = new Map([
    ["p00", new Set(["p01", "p02", "p36"])],
    ["p37", new Set(["p38"])],
  ]);
  const expected: [string, string][] = bruteEnvelopePairs(parts, exclusions);
  assert.ok(expected.length > 0);

  const shuffled: IAutoMovieSceneCollision.IPart[] = parts.map((_, index) => parts[(index * 29 + 7) % parts.length]!);
  for (const refinement of [undefined, "region"] as const) {
    const baseline = measureScene({ seconds: 0, tolerance, parts, maxComparisons: 50_000, refinement }, exclusions);
    const permuted = measureScene({ seconds: 0, tolerance, parts: shuffled, maxComparisons: 50_000, refinement }, exclusions);
    assert.equal(baseline.budgetExhausted, false);
    assert.deepEqual(baseline.findings.map(({ first, second }) => [first, second]), expected);
    assert.deepEqual(permuted.findings, baseline.findings);
    assert.deepEqual(permuted.compared, baseline.compared);
  }
});

test("prunes interleaved multi-part groups and regions with bipartite sweep", () => {
  const parts: IAutoMovieSceneCollision.IPart[] = [
    ...Array.from({ length: 50 }, (_: unknown, i: number): IAutoMovieSceneCollision.IPart =>
      envelope(`g1/${i}`, [i * 2, 0, 0], [i * 2 + 0.5, 0.5, 0.5], { kind: "rigid-assembly", id: "g1" }, `r${i}`),
    ),
    ...Array.from({ length: 50 }, (_: unknown, i: number): IAutoMovieSceneCollision.IPart =>
      envelope(`g2/${i}`, [i * 2 + 1, 0, 0], [i * 2 + 1.5, 0.5, 0.5], { kind: "rigid-assembly", id: "g2" }, `r${i}`),
    ),
  ];
  // Disjoint interleaved: O(M + N) comparisons (~99) instead of 2,500.
  const partSweep = measureScene({ seconds: 0, tolerance, parts, maxComparisons: 500 });
  assert.equal(partSweep.budgetExhausted, false);
  assert.deepEqual(partSweep.findings, []);
  assert.ok(partSweep.compared.parts <= 150, `expected <= 150 part comparisons, got ${partSweep.compared.parts}`);

  const regionSweep = measureScene({ seconds: 0, tolerance, parts, maxComparisons: 500, refinement: "region" });
  assert.equal(regionSweep.budgetExhausted, false);
  assert.deepEqual(regionSweep.findings, []);
  assert.ok(regionSweep.compared.regions <= 150, `expected <= 150 region comparisons, got ${regionSweep.compared.regions}`);

  // Nudging one pair into contact still detects it cleanly under both modes.
  const touching: IAutoMovieSceneCollision.IPart[] = [
    ...parts.slice(0, 75),
    envelope("g2/25", [50.25, 0, 0], [50.75, 0.5, 0.5], { kind: "rigid-assembly", id: "g2" }, "r25"),
    ...parts.slice(76),
  ];
  for (const refinement of [undefined, "region"] as const) {
    const hit = measureScene({ seconds: 0, tolerance, parts: touching, maxComparisons: 500, refinement });
    assert.equal(hit.budgetExhausted, false);
    assert.deepEqual(hit.findings.map(({ first, second }) => [first, second]), [["g1/25", "g2/25"]]);
  }
});
