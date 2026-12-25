import { AutoMovieGeometrySingleRounding } from "@automovie/geometry";
import type { IAutoMovieSceneCollision as Scene, IAutoMovieSubjectBox } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureScene } from "./measureScene";

const zero = { x: 0, y: 0, z: 0 };

function part(id: string, x: number): Scene.IPart {
  const pose = { position: zero, rotation: { ...zero, w: 1 } };
  return { id, geometry: { kind: "shape", basis: "displayed", collider: {
    body: id, bone: "root", pose: { ...pose, position: { ...zero, x } },
    shape: { kind: "sphere", radius: 1, transform: pose, material: "rigid", id },
  } } };
}

function envelope(
  id: string,
  min: readonly [number, number, number],
  max: readonly [number, number, number],
  group?: Scene.IGroup,
  region?: string,
): Scene.IPart {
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

/** Single-precision box margin read from its single owner. */
function boxMargin(box: IAutoMovieSubjectBox): number {
  return AutoMovieGeometrySingleRounding.reach(
    box.min.x, box.max.x,
    box.min.y, box.max.y,
    box.min.z, box.max.z,
  );
}

/** Independent O(N^2) oracle for envelope pairs under the exact margin law. */
function bruteEnvelopePairs(
  parts: readonly Scene.IPart[],
  exclusions?: ReadonlyMap<string, ReadonlySet<string>>,
): [string, string][] {
  const pairs: [string, string][] = [];
  for (let i: number = 0; i < parts.length; ++i) {
    const a: Scene.IPart = parts[i]!;
    if (a.geometry?.kind !== "envelope") continue;
    const am: number = boxMargin(a.geometry.bounds);
    for (let j: number = i + 1; j < parts.length; ++j) {
      const b: Scene.IPart = parts[j]!;
      if (b.geometry?.kind !== "envelope") continue;
      if (a.group && b.group && a.group.kind === b.group.kind && a.group.id === b.group.id) continue;
      const [first, second] = a.id < b.id ? [a.id, b.id] : [b.id, a.id];
      if (exclusions?.get(first)?.has(second) || exclusions?.get(second)?.has(first)) continue;
      const bm: number = boxMargin(b.geometry.bounds);
      const margin: number = am + bm;
      const ab: IAutoMovieSubjectBox = a.geometry.bounds;
      const bb: IAutoMovieSubjectBox = b.geometry.bounds;
      if (
        ab.min.x <= bb.max.x + margin && bb.min.x <= ab.max.x + margin &&
        ab.min.y <= bb.max.y + margin && bb.min.y <= ab.max.y + margin &&
        ab.min.z <= bb.max.z + margin && bb.min.z <= ab.max.z + margin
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
  const request = { seconds: 2, parts, maxComparisons: 3, allowances: [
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
    const parts: Scene.IPart[] = Array.from({ length: 400 }, (_: unknown, i: number): Scene.IPart => {
      const min: [number, number, number] = [0, 0, 0];
      const max: [number, number, number] = [0.5, 0.5, 0.5];
      min[axis] = i * 2;
      max[axis] = i * 2 + 0.5;
      return envelope(`box/${i}`, min, max);
    });
    const result = measureScene({ seconds: 0, parts, maxComparisons: 1000 });
    assert.equal(result.budgetExhausted, false);
    assert.deepEqual(result.findings, []);
    assert.equal(result.compared.groups, 399);
    assert.equal(result.compared.parts, 0);

    // Permuted input yields identical comparison counts and findings.
    const reversed = measureScene({ seconds: 0, parts: [...parts].reverse(), maxComparisons: 1000 });
    assert.deepEqual(reversed.compared, result.compared);
    assert.equal(reversed.budgetExhausted, false);
  }

  const zeroBudget = measureScene({
    seconds: 0,
    parts: [envelope("a", [0, 0, 0], [1, 1, 1]), envelope("b", [10, 0, 0], [11, 1, 1])],
    maxComparisons: 0,
  });
  assert.equal(zeroBudget.budgetExhausted, true);
  assert.equal(zeroBudget.compared.groups, 0);
});

test("preserves conservative overlaps under asymmetric margins and extreme coordinates", () => {
  // Small box [0, 1] has margin ~3.8e-6; huge box [1.01, 1e6] has margin ~3.81.
  // The gap (0.01) exceeds small.margin but lies well inside the sum of both.
  const small: Scene.IPart = envelope("small", [0, 0, 0], [1, 1, 1]);
  const huge: Scene.IPart = envelope("huge", [1.01, 0, 0], [1e6, 1, 1]);
  const far: Scene.IPart = envelope("far", [1e6 + 50, 0, 0], [1e6 + 51, 1, 1]);
  const asymmetric = measureScene({ seconds: 0, parts: [small, huge, far], maxComparisons: 100 });
  assert.equal(asymmetric.budgetExhausted, false);
  assert.deepEqual(
    asymmetric.findings.map(({ first, second }) => [first, second]),
    [["huge", "small"]],
  );

  // Same asymmetric check on negative large coordinates and Y/Z axes.
  const hugeY: Scene.IPart = envelope("huge-y", [0, -1e8, 0], [1, -1.5, 1]);
  const smallY: Scene.IPart = envelope("small-y", [0, 0, 0], [1, 1, 1]);
  const asymY = measureScene({ seconds: 0, parts: [smallY, hugeY], maxComparisons: 100 });
  assert.deepEqual(
    asymY.findings.map(({ first, second }) => [first, second]),
    [["huge-y", "small-y"]],
  );

  // Just inside vs just outside the margin at coordinate scale 1e6.
  const base: Scene.IPart = envelope("base", [1e6, 0, 0], [1e6 + 1, 1, 1]);
  const margin: number = boxMargin((base.geometry as Extract<Scene.IPart["geometry"], { kind: "envelope" }>).bounds);
  const inside: Scene.IPart = envelope("inside", [1e6 + 1 + margin * 0.5, 0, 0], [1e6 + 2 + margin * 0.5, 1, 1]);
  const outside: Scene.IPart = envelope("outside", [1e6 + 1 + margin * 2.5, 0, 0], [1e6 + 2 + margin * 2.5, 1, 1]);
  const boundary = measureScene({ seconds: 0, parts: [base, inside, outside], maxComparisons: 100 });
  assert.deepEqual(
    boundary.findings.map(({ first, second }) => [first, second]),
    // The last two boxes are two base margins apart less their width, so they touch too.
    [["base", "inside"], ["inside", "outside"]],
  );
});

test("a gap counts by the size of the scene, for grains as for a town", () => {
  const boxes = (size: number, gap: number): Scene.IPart[] => [
    envelope("a", [0, 0, 0], [size, size, size]),
    envelope("b", [size + gap, 0, 0], [2 * size + gap, size, size]),
  ];
  for (const size of [0.001, 1, 1000]) {
    // The margins together are 3 * size * 2^-18, about 1.1e-5 of the size.
    const apart = measureScene({ seconds: 0, parts: boxes(size, size * 2e-5), maxComparisons: 100 });
    assert.deepEqual(apart.findings, [], `apart at ${size}`);
    const close = measureScene({ seconds: 0, parts: boxes(size, size * 5e-6), maxComparisons: 100 });
    assert.equal(close.findings.length, 1, `close at ${size}`);
  }
});

test("matches brute-force oracle across multi-group, region, exclusion and shuffled scenes", () => {
  const parts: Scene.IPart[] = [];
  for (let i: number = 0; i < 60; ++i) {
    const gx: number = ((i * 17) % 7) * 0.9;
    const gy: number = ((i * 23) % 5) * 0.9;
    const gz: number = ((i * 11) % 4) * 0.9;
    const group: Scene.IGroup | undefined = i < 36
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

  const shuffled: Scene.IPart[] = parts.map((_, index) => parts[(index * 29 + 7) % parts.length]!);
  for (const refinement of [undefined, "region"] as const) {
    const baseline = measureScene({ seconds: 0, parts, maxComparisons: 50_000, refinement }, exclusions);
    const permuted = measureScene({ seconds: 0, parts: shuffled, maxComparisons: 50_000, refinement }, exclusions);
    assert.equal(baseline.budgetExhausted, false);
    assert.deepEqual(baseline.findings.map(({ first, second }) => [first, second]), expected);
    assert.deepEqual(permuted.findings, baseline.findings);
    assert.deepEqual(permuted.compared, baseline.compared);
  }
});

test("prunes interleaved multi-part groups and regions with bipartite sweep", () => {
  const parts: Scene.IPart[] = [
    ...Array.from({ length: 50 }, (_: unknown, i: number): Scene.IPart =>
      envelope(`g1/${i}`, [i * 2, 0, 0], [i * 2 + 0.5, 0.5, 0.5], { kind: "rigid-assembly", id: "g1" }, `r${i}`),
    ),
    ...Array.from({ length: 50 }, (_: unknown, i: number): Scene.IPart =>
      envelope(`g2/${i}`, [i * 2 + 1, 0, 0], [i * 2 + 1.5, 0.5, 0.5], { kind: "rigid-assembly", id: "g2" }, `r${i}`),
    ),
  ];
  // Disjoint interleaved: O(M + N) comparisons (~99) instead of 2,500.
  const partSweep = measureScene({ seconds: 0, parts, maxComparisons: 500 });
  assert.equal(partSweep.budgetExhausted, false);
  assert.deepEqual(partSweep.findings, []);
  assert.ok(partSweep.compared.parts <= 150, `expected <= 150 part comparisons, got ${partSweep.compared.parts}`);

  const regionSweep = measureScene({ seconds: 0, parts, maxComparisons: 500, refinement: "region" });
  assert.equal(regionSweep.budgetExhausted, false);
  assert.deepEqual(regionSweep.findings, []);
  assert.ok(regionSweep.compared.regions <= 150, `expected <= 150 region comparisons, got ${regionSweep.compared.regions}`);

  // Nudging one pair into contact still detects it cleanly under both modes.
  const touching: Scene.IPart[] = [
    ...parts.slice(0, 75),
    envelope("g2/25", [50.25, 0, 0], [50.75, 0.5, 0.5], { kind: "rigid-assembly", id: "g2" }, "r25"),
    ...parts.slice(76),
  ];
  for (const refinement of [undefined, "region"] as const) {
    const hit = measureScene({ seconds: 0, parts: touching, maxComparisons: 500, refinement });
    assert.equal(hit.budgetExhausted, false);
    assert.deepEqual(hit.findings.map(({ first, second }) => [first, second]), [["g1/25", "g2/25"]]);
  }
});
