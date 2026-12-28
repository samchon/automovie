import type { IAutoMovieRigMaterial } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseLayer } from "./ILooseLayer";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSide } from "./ILooseSide";
import { easePress } from "./easePress";
import { listLevels } from "./listLevels";
import { prepareLayers } from "./prepareLayers";
import { pressDepth } from "./pressDepth";
import { pressMatter } from "./pressMatter";
import { readLooseRule } from "./readLooseRule";

const one = { area: 0, part: 1 };

test("two sides give way each up to its own depth, and are firm behind it", (): void => {
  // One millimetre at 100 newtons and four at 100, the first at most half a millimetre deep.
  const sides: readonly [ILooseSide, ILooseSide] = [{ compliance: 1e-5, most: 5e-4, damping: null }, { compliance: 4e-5, most: 4e-3, damping: null }];
  const rule = { give: 5e-5, layers: [], sides };
  function near(found: { readonly force: number; readonly give: number; readonly first: number }, force: number, give: number, first: number): void {
    assert.ok(Math.abs(found.force - force) < 1e-6 * force && Math.abs(found.give - give) < 1e-12 && Math.abs(found.first - first) < 1e-12, JSON.stringify(found));
  }
  near(pressMatter(rule, 1e-7, one, 0.001), 20, 5e-5, 2e-4);
  // The first is at its end at 50 newtons, the second at 100.
  near(pressMatter(rule, 1e-7, one, 5e-4 + 4e-5 * 70), 70, 4e-5, 5e-4);
  near(pressMatter(rule, 1e-7, one, 4.5e-3 + 1e-7 * 200), 300, 1e-7, 5e-4);
});

test("a compression that is let go runs out in the time that its matter tells", (): void => {
  // The push is gone where the depth falls by itself over the time: 0.002 metres over 0.05 seconds.
  assert.deepEqual(easePress(30, 1e4, 0.002, -0.0401, 0.05, 0.01), { press: 0, climb: 0, deepen: 0 });
  const [depth, rate, late, reach]: [number, number, number, number] = [0.002, 0.3, 0.05, 0.004];
  function pressAt(more: number, faster: number): number {
    // The push grows with the square of the depth, and the speed with the way of the step.
    const now: number = depth + more;
    return easePress(5e6 * now * now, 1e7 * now, now, rate + faster / reach, late, reach).press;
  }
  const { climb, deepen } = easePress(5e6 * depth * depth, 1e7 * depth, depth, rate, late, reach);
  const [slope, steady]: readonly number[] = [1, 0].map((moves) => (pressAt(1e-8, 1e-8 * moves) - pressAt(-1e-8, -1e-8 * moves)) / 2e-8);
  assert.ok(Math.abs(climb / slope - 1) < 1e-5, `${climb} instead of ${slope}`);
  assert.ok(Math.abs(deepen / steady - 1) < 1e-5, `${deepen} instead of ${steady} at one speed`);
});

test.each([8, 16])("pressure preparation walks %i measured depths in order", (count): void => {
  let reads = 0;
  const data = Array.from({ length: count }, (_, i) => ({
    force: Math.ceil((i + 1) / 2),
    depth: (i + 1) / 1024,
  }));
  // Count accesses to the computed knots, including preparation. The
  // source rows themselves are read once even by a quadratic table build.
  const rows = new Proxy(data, {
    get(target, key, receiver) {
      if (key !== "map") return Reflect.get(target, key, receiver);
      return (write: (row: typeof data[number]) => number[]) =>
        target.map((row) => new Proxy(write(row), {
          get(pair, field, owner) {
            if (field === "0" || field === "1") ++reads;
            return Reflect.get(pair, field, owner);
          },
        }));
    },
  });
  const prepared = prepareLayers([{ side: 0, pressed: { rows, area: 1, greatest: count / 1024 } }]);
  assert.equal(prepared.pressures.length, count / 2 + 1);
  for (let i = 1; i <= count / 2; ++i) {
    assert.equal(prepared.leastSum[i], (2 * i - 1) / 1024);
    assert.equal(prepared.mostSum[i], 2 * i / 1024);
  }
  assert.ok(reads <= 10 * count, String(reads));
  for (const pressure of [count / 2, 1.5, 0, 1, count]) {
    const before = pressure === 0 ? 0 : pressure === 1.5 ? 2.5 : Math.min(count, 2 * pressure - 1);
    const after = pressure === 1.5 ? 2.5 : Math.min(count, 2 * pressure);
    assert.deepEqual(prepared.reach(pressure, false), [before / 1024, 0]);
    assert.deepEqual(prepared.reach(pressure, true), [after / 1024, 0]);
  }
});

test("precomputed layer plateau tables match reference knot evaluation bit-for-bit across ramps, plateaus and tail", (): void => {
  // Side 0 has a constant-pressure plateau at 100 Pa (from 0.01 m to 0.02 m) then rises to 500 Pa at 0.03 m.
  // Side 1 rises linearly to 300 Pa at 0.01 m and extends to 0.05 m (1500 Pa).
  const layers: readonly ILooseLayer[] = [
    {
      side: 0,
      pressed: {
        area: 2,
        rows: [
          { force: 200, depth: 0.01 },
          { force: 200, depth: 0.02 },
          { force: 1_000, depth: 0.03 },
        ],
        greatest: 0.03,
      },
    },
    {
      side: 1,
      pressed: {
        area: 1,
        rows: [{ force: 300, depth: 0.01 }],
        greatest: 0.05,
      },
    },
  ];
  const prepared = prepareLayers(layers);
  assert.deepEqual([...prepared.pressures], [0, 100, 300, 500, 1500]);
  assert.deepEqual(
    listLevels(layers),
    [0.01 + 1 / 300, 0.02 + 1 / 300, 0.025 + 0.01, 0.03 + 0.05 / 3, 0.08],
  );
  const rule = {
    give: 1e-6,
    layers,
    sides: [
      { compliance: 4e-7, most: Infinity, damping: null },
      { compliance: 6e-7, most: Infinity, damping: null },
    ] as const,
  };
  const firm: number = 1e-7;
  const contact = { area: 0.5, part: 0.25 };
  const own: number = ((rule.give + firm) * contact.area) / contact.part;
  const lean: number = (rule.sides[0].compliance * contact.area) / contact.part;
  // Probe first ramp, plateau interior, post-plateau ramp, upper ramp, and beyond-greatest tail.
  const depths: readonly number[] = [0.005, 0.015, 0.028, 0.04, 0.06, 0.12];
  for (const depth of depths) {
    const actual = pressMatter(rule, firm, contact, depth, prepared);
    const fresh = pressMatter(rule, firm, contact, depth);
    assert.ok(Object.is(actual.force, fresh.force));
    assert.ok(Object.is(actual.give, fresh.give));
    assert.ok(Object.is(actual.first, fresh.first));
    // Independent reference using reach(pressure, false/true) at each knot pressure.
    let from: number = 0;
    let low: number = 0;
    let before: readonly [number, number] = [0, 0];
    let expected: { readonly force: number; readonly give: number; readonly first: number } | null = null;
    for (const pressure of prepared.pressures) {
      const least = prepared.reach(pressure, false);
      const most = prepared.reach(pressure, true);
      const near: number = least[0] + least[1] + own * pressure;
      const far: number = most[0] + most[1] + own * pressure;
      if (depth <= far && depth > near) {
        expected = {
          force: pressure * contact.area,
          give: depth / (pressure * contact.area),
          first: lean * pressure + least[0] + ((most[0] - least[0]) * (depth - near)) / (far - near),
        };
        break;
      }
      if (depth <= near && near > low) {
        const share: number = (depth - low) / (near - low);
        const now: number = from + share * (pressure - from);
        expected = {
          force: now * contact.area,
          give: (near - low) / ((pressure - from) * contact.area),
          first: lean * now + before[0] + share * (least[0] - before[0]),
        };
        break;
      }
      from = pressure;
      low = far;
      before = most;
    }
    if (expected === null) {
      const now: number = from + (depth - low) / own;
      expected = {
        force: now * contact.area,
        give: own / contact.area,
        first: lean * now + before[0],
      };
    }
    assert.ok(Object.is(actual.force, expected.force), `force mismatch at depth=${depth}`);
    assert.ok(Object.is(actual.give, expected.give), `give mismatch at depth=${depth}`);
    assert.ok(Object.is(actual.first, expected.first), `first mismatch at depth=${depth}`);
  }
});

test("hoisted layer preparation reads rows once across N and 2N queries and re-reads for a distinct layer", (): void => {
  const partA: AutoMoviePhysicsLooseSimulation.IPart = { body: 0, link: 0, loose: null };
  const partB: AutoMoviePhysicsLooseSimulation.IPart = { body: 1, link: null, loose: 0 };
  let rowReads: number = 0;
  const rowsData: readonly { readonly force: number; readonly depth: number }[] = [
    { force: 200, depth: 0.01 },
    { force: 1_000, depth: 0.02 },
  ];
  const makeMaterial = (id: string, greatest: number): IAutoMovieRigMaterial => ({
    id,
    friction: 0.5,
    restitution: 0.2,
    pressed: {
      area: 1,
      greatest,
      get rows(): readonly { readonly force: number; readonly depth: number }[] {
        ++rowReads;
        return rowsData;
      },
    },
  });
  const materialA: IAutoMovieRigMaterial = makeMaterial("foam-a", 0.04);
  const ruleA: ILooseRule = readLooseRule([], partA, partB, materialA, null, 0.5);
  assert.equal(rowReads, 1);

  const n: number = 10;
  for (let i: number = 1; i <= n; ++i)
    pressMatter(ruleA, 1e-7, { area: 0.5, part: 1 }, 0.002 * i);
  assert.equal(rowReads, 1, `expected 1 row read after N=${n} pressMatter queries`);

  for (let i: number = 1; i <= 2 * n; ++i)
    pressMatter(ruleA, 1e-7, { area: 0.5, part: 1 }, 0.001 * i);
  assert.equal(rowReads, 1, `expected 1 row read after 2N=${2 * n} pressMatter queries`);

  for (let i: number = 1; i <= n; ++i)
    pressDepth(ruleA, 1e-7, 0.5, 0.003 * i, 0, 1e-4, 1 / 480);
  assert.equal(rowReads, 1, `expected 1 row read after N=${n} pressDepth queries`);

  // Positive control: a distinct layered rule reads its rows once upon creation.
  const materialB: IAutoMovieRigMaterial = makeMaterial("foam-b", 0.06);
  const ruleB: ILooseRule = readLooseRule([], partA, partB, materialB, null, 0.5);
  assert.equal(rowReads, 2);
  const resB = pressMatter(ruleB, 1e-7, { area: 0.5, part: 1 }, 0.05);
  assert.ok(resB.force > 0);
  assert.equal(rowReads, 2);
});

test("layered contact with zero area beyond greatest depth returns finite zero force instead of NaN", (): void => {
  const layers: readonly ILooseLayer[] = [
    {
      side: 1,
      pressed: {
        area: 0.01,
        rows: [
          { force: 1, depth: 0.001 },
          { force: 3, depth: 0.002 },
        ],
        greatest: 0.01,
      },
    },
  ];
  const rule: ILooseRule = {
    statement: -1,
    kind: "meets",
    friction: 0.5,
    sliding: 0.5,
    restitution: 0,
    guesses: [],
    stated: false,
    ratio: 0,
    give: null,
    layers,
    sides: null,
    rolling: 0,
    still: null,
    resists: 0,
    breaks: null,
  };
  const pressed = pressMatter(rule, 1e-7, { area: 0, part: 1 }, 0.02);
  assert.equal(pressed.force, 0);
  assert.equal(pressed.give, Infinity);
  assert.equal(pressed.first, 0.01);
  assert.equal(pressDepth(rule, 1e-7, 0, 0.02, 0, 1e-4, 1 / 480), 0);
});

test("hoisted unlayered sides tables match reference bit-for-bit and skip per-query sides reads across N and 2N", (): void => {
  const partA: AutoMoviePhysicsLooseSimulation.IPart = { body: 0, link: 0, loose: null };
  const partB: AutoMoviePhysicsLooseSimulation.IPart = { body: 1, link: null, loose: 0 };
  const firm: number = 1e-7;

  /** Independent unoptimized reference matching original flatMap/sort/reduce algebra. */
  function referenceUnlayered(
    sides: readonly [ILooseSide, ILooseSide],
    depth: number,
  ): { readonly force: number; readonly give: number; readonly first: number } {
    const ends: readonly number[] = sides
      .flatMap(({ compliance, most }) => (compliance > 0 && most < Infinity ? [most / compliance] : []))
      .sort((a, b) => a - b);
    let [from, low]: [number, number] = [0, 0];
    for (const end of [...ends, Infinity]) {
      const own: number =
        sides.reduce(
          (sum, { compliance, most }) => sum + (compliance > 0 && most / compliance > from ? compliance : 0),
          0,
        ) || firm;
      if (depth <= low + own * (end - from)) {
        const force: number = from + (depth - low) / own;
        return {
          force,
          give: own,
          first: Math.min(sides[0].compliance * force, sides[0].most),
        };
      }
      [from, low] = [end, low + own * (end - from)];
    }
    throw new Error("unreachable");
  }

  // Exact Object.is bit-identity across distinct saturation regimes:
  // 1) two distinct finite caps, 2) equal caps, 3) zero cap, 4) one infinite cap, 5) zero compliance on side 0.
  const materialPairs: readonly (readonly [IAutoMovieRigMaterial, IAutoMovieRigMaterial])[] = [
    [
      { id: "s0", friction: 0.5, restitution: 0, compliance: 1e-5, maximumCompression: 5e-4 },
      { id: "s1", friction: 0.5, restitution: 0, compliance: 4e-5, maximumCompression: 4e-3 },
    ],
    [
      { id: "eq0", friction: 0.5, restitution: 0, compliance: 2e-5, maximumCompression: 1e-3 },
      { id: "eq1", friction: 0.5, restitution: 0, compliance: 4e-5, maximumCompression: 2e-3 },
    ],
    [
      { id: "z0", friction: 0.5, restitution: 0, compliance: 2e-5, maximumCompression: 0 },
      { id: "z1", friction: 0.5, restitution: 0, compliance: 3e-5, maximumCompression: 1.5e-3 },
    ],
    [
      { id: "inf0", friction: 0.5, restitution: 0, compliance: 2e-5 },
      { id: "fin1", friction: 0.5, restitution: 0, compliance: 3e-5, maximumCompression: 9e-4 },
    ],
    [
      { id: "firm0", friction: 0.5, restitution: 0, compliance: 0, maximumCompression: 1e-3 },
      { id: "soft1", friction: 0.5, restitution: 0, compliance: 5e-5, maximumCompression: 2e-3 },
    ],
  ];
  const probeDepths: readonly number[] = [1e-6, 5e-4, 0.001, 0.0025, 0.0045, 0.01];
  for (const [m0, m1] of materialPairs) {
    const rule: ILooseRule = readLooseRule([], partA, partB, m0, m1, 0.5);
    assert.ok(rule.sides !== null);
    for (const depth of probeDepths) {
      const actual = pressMatter(rule, firm, one, depth);
      const expected = referenceUnlayered(rule.sides, depth);
      assert.ok(Object.is(actual.force, expected.force), `${m0.id}/${m1.id} force at ${depth}`);
      assert.ok(Object.is(actual.give, expected.give), `${m0.id}/${m1.id} give at ${depth}`);
      assert.ok(Object.is(actual.first, expected.first), `${m0.id}/${m1.id} first at ${depth}`);
    }
  }

  // Deterministic work-count guard: once readLooseRule prepares the rule, N and 2N pressMatter queries
  // perform 0 reads of sides[i].compliance/most; positive control without preparedSides reads sides.
  const baseRule: ILooseRule = readLooseRule([], partA, partB, materialPairs[0]![0], materialPairs[0]![1], 0.5);
  assert.ok(baseRule.sides !== null);
  let sidePropReads: number = 0;
  const wrapSide = (side: ILooseSide): ILooseSide => ({
    get compliance(): number {
      ++sidePropReads;
      return side.compliance;
    },
    get most(): number {
      ++sidePropReads;
      return side.most;
    },
    damping: side.damping,
  });
  const countedPrepared: ILooseRule = {
    ...baseRule,
    sides: [wrapSide(baseRule.sides[0]), wrapSide(baseRule.sides[1])],
  };
  const n: number = 10;
  for (let i: number = 1; i <= n; ++i)
    pressMatter(countedPrepared, firm, one, 0.0005 * i);
  assert.equal(sidePropReads, 0, `expected 0 sides property reads after N=${n} queries, got ${sidePropReads}`);
  for (let i: number = 1; i <= 2 * n; ++i)
    pressMatter(countedPrepared, firm, one, 0.0003 * i);
  assert.equal(sidePropReads, 0, `expected 0 sides property reads after 2N=${2 * n} queries, got ${sidePropReads}`);

  // Positive control: a fresh rule without hoisted preparation reads sides properties on query.
  const { preparedSides: _omit, ...unprepared } = countedPrepared;
  const fallback = pressMatter(unprepared, firm, one, 0.002);
  assert.ok(fallback.force > 0);
  assert.ok(sidePropReads > 0, "positive control without preparedSides must read sides properties");
});

test("pressMatter binary-searches large pressure tables instead of scanning linearly (W15)", (): void => {
  const rowCount: number = 64;
  const rows = Array.from({ length: rowCount }, (_, i) => ({
    force: (i + 1) * (i + 1) * 10,
    depth: (i + 1) * 0.001,
  }));
  const layers: readonly ILooseLayer[] = [
    { side: 0, pressed: { area: 1, rows, greatest: rowCount * 0.001 } },
  ];
  const rawPrepared = prepareLayers(layers);
  let pressureReads: number = 0;
  const countedPrepared = {
    ...rawPrepared,
    pressures: new Proxy(rawPrepared.pressures, {
      get: (target, prop) => {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++pressureReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    }),
  };
  const rule = { give: 1e-6, layers, sides: null };
  const depth: number = 0.0585;
  const actual = pressMatter(rule, 1e-7, { area: 1, part: 1 }, depth, countedPrepared);
  const expected = pressMatter(rule, 1e-7, { area: 1, part: 1 }, depth, rawPrepared);
  assert.ok(Object.is(actual.force, expected.force));
  assert.ok(Object.is(actual.give, expected.give));
  assert.ok(Object.is(actual.first, expected.first));
  // Binary search on 65 knots reads <= 12 pressure entries (linear scan read 59 entries at depth 0.0585).
  assert.ok(pressureReads <= 12, `expected <= 12 pressure reads, got ${pressureReads}`);
});

test("layered contact at zero depth with zero firm compliance returns zero force instead of -Infinity", (): void => {
  const layers: readonly ILooseLayer[] = [
    { side: 0, pressed: { area: 2, rows: [{ force: 200, depth: 0.01 }, { force: 1_000, depth: 0.02 }], greatest: 0.02 } },
    { side: 1, pressed: { area: 1, rows: [{ force: 300, depth: 0.01 }], greatest: 0.05 } },
  ];
  const zero = pressMatter({ give: null, layers, sides: null }, 0, { area: 0.05, part: 0.25 }, 0);
  assert.equal(zero.force, 0);
  assert.equal(zero.first, 0);
  assert.ok(zero.give > 0 && zero.give < Infinity);
});
