import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseLayer } from "./ILooseLayer";
import type { ILooseRule } from "./ILooseRule";
import { easePress } from "./easePress";
import { pressDepth } from "./pressDepth";
import { pressMatter } from "./pressMatter";
import { readRunOut } from "./readRunOut";

const RULE: ILooseRule = {
  statement: -1, kind: "meets", friction: 0, sliding: 0, restitution: 0, guesses: [], stated: false, ratio: 0,
  give: null, layers: [], sides: null, rolling: 0, still: null, resists: 0, breaks: null,
};

/** Pressure that rises in two parts, over one whose rise is even. */
const LAYERS: readonly ILooseLayer[] = [
  { side: 0, pressed: { area: 2, rows: [{ force: 200, depth: 0.01 }, { force: 1_000, depth: 0.02 }], greatest: 0.02 } },
  { side: 1, pressed: { area: 1, rows: [{ force: 300, depth: 0.01 }], greatest: 0.05 } },
];

test.each<readonly [string, ILooseRule]>([
  ["an even spring", { ...RULE, give: 1e-5 }],
  ["two sides that are firm behind their depths", {
    ...RULE, give: 5e-5, sides: [{ compliance: 1e-5, most: 5e-4, damping: null }, { compliance: 4e-5, most: 4e-3, damping: null }],
  }],
  ["two layers", { ...RULE, layers: LAYERS }],
])("the push of %s balances the way that it gives, at any depth and mass", (_, rule): void => {
  const [firm, area]: readonly [number, number] = [1e-7, 0.5];
  let readings: number = 0;
  const counted: ILooseRule = { ...rule, get ratio(): number { ++readings; return 0; } };
  let most: number = 0;
  for (const depth of [1e-5, 1e-3, 0.04])
    for (const light of [1e-9, 1e-5, 1e-2, 10]) {
      readings = 0;
      const push: number = pressDepth(counted, firm, area, depth, 0, light, 1 / 480);
      most = Math.max(most, readings);
      const left: number = depth - push * light;
      const { force } = pressMatter(rule, firm, { area, part: 1 }, left);
      assert.ok(Math.abs(force * light - push * light) <= 3e-6 * depth, `${push} N for ${force} N at ${depth} m and ${light} m/N`);
    }
  assert.ok(most <= 3, `undamped piecewise-linear solves in closed form (${most} readings)`);
});

test("nothing is pushed that does not overlap, and nothing is left between two firm sides", (): void => {
  assert.equal(pressDepth({ ...RULE, give: 1e-5 }, 1e-7, 1, 0, 0, 1e-3, 1 / 480), 0);
  assert.equal(pressDepth({ ...RULE, give: 1e-5 }, 1e-7, 1, -0.01, 0, 1e-3, 1 / 480), 0);
  assert.equal(pressDepth(RULE, 1e-7, 1, 0.002, 0, 1e-3, 1 / 480), 2);
  assert.equal(pressDepth(RULE, 1e-7, 1, 0.002, 0, 0, 1 / 480), 0);
  assert.equal(pressDepth({ ...RULE, give: 1e-5 }, 1e-7, 1, 0.002, 0, 0, 1 / 480), 200);
});

test("linear springs resolve in closed form across begun branches while capped and layered controls iterate", (): void => {
  const firm: number = 1e-7;
  const area: number = 0.5;
  const length: number = 1 / 480;
  const linearRules: readonly ILooseRule[] = [
    { ...RULE, give: 1e-5, ratio: 0.4 },
    {
      ...RULE,
      give: 5e-5,
      ratio: 0.6,
      sides: [
        { compliance: 2e-5, most: Infinity, damping: 0.01 },
        { compliance: 3e-5, most: Infinity, damping: 0.02 },
      ],
    },
    {
      ...RULE,
      give: 5e-5,
      ratio: 0.3,
      sides: [
        { compliance: 2e-5, most: Infinity, damping: null },
        { compliance: 3e-5, most: Infinity, damping: null },
      ],
    },
  ];
  for (const base of linearRules) {
    for (const depth of [1e-4, 0.01]) {
      for (const begun of [-depth, 0, 0.5 * depth, 5 * depth]) {
        for (const light of [1e-7, 1e-4, 1e-2]) {
          let readings: number = 0;
          const counted: ILooseRule = {
            ...base,
            get ratio(): number {
              ++readings;
              return base.ratio;
            },
          };
          const push: number = pressDepth(counted, firm, area, depth, begun, light, length);
          assert.ok(readings <= 2, `linear spring took ${readings} reads (begun=${begun}, depth=${depth}, light=${light})`);
          const own: number = depth - push * light;
          assert.ok(own >= 0 && own <= depth + 1e-12 * depth, `own=${own} out of [0, ${depth}]`);
          const { force, give, first } = pressMatter(base, firm, { area, part: 1 }, own);
          const late: number = own > 0 && force > 0
            ? readRunOut(base, first, own, (length * length) / light, force / own)
            : 0;
          const expectedPush: number = own > 0 && force > 0
            ? easePress(force, 1 / give, own, (own - begun) / length, late, length).press
            : 0;
          assert.ok(
            Math.abs(expectedPush * light - push * light) <= (1 / 1_048_576) * depth,
            `residual ${Math.abs(expectedPush * light - push * light)} > share*depth for begun=${begun}`,
          );
        }
      }
    }
  }
  // Unloading where damping cancels the linear spring completely (`share <= 0`) yields zero push.
  let unloadReads: number = 0;
  const damped: ILooseRule = {
    ...RULE,
    give: 1e-5,
    sides: [
      { compliance: 5e-6, most: Infinity, damping: 0.1 },
      { compliance: 5e-6, most: Infinity, damping: 0.1 },
    ],
    get ratio(): number {
      ++unloadReads;
      return 0;
    },
  };
  assert.equal(pressDepth(damped, firm, area, 0.001, 0.005, 1e-4, length), 0);
  assert.ok(unloadReads <= 2, `unloading took ${unloadReads} reads`);

  // Positive control 1: capped two-side spring with damping brackets its active segment and settles tightly.
  let cappedReads: number = 0;
  const capped: ILooseRule = {
    ...RULE,
    give: 5e-5,
    sides: [
      { compliance: 1e-5, most: 5e-4, damping: null },
      { compliance: 4e-5, most: 4e-3, damping: null },
    ],
    get ratio(): number {
      ++cappedReads;
      return 0.5;
    },
  };
  const cappedPush: number = pressDepth(capped, firm, area, 0.04, 0, 1e-5, length);
  assert.ok(cappedPush > 0);
  const cappedOwn: number = 0.04 - cappedPush * 1e-5;
  const cappedMatter = pressMatter(capped, firm, { area, part: 1 }, cappedOwn);
  const cappedLate: number = readRunOut(capped, cappedMatter.first, cappedOwn, (length * length) / 1e-5, cappedMatter.force / cappedOwn);
  const cappedExpected: number = easePress(cappedMatter.force, 1 / cappedMatter.give, cappedOwn, cappedOwn / length, cappedLate, length).press;
  assert.ok(Math.abs(cappedExpected * 1e-5 - cappedPush * 1e-5) <= 2e-6 * 0.04);
  assert.ok(cappedReads <= 10, `capped damped solve took ${cappedReads} reads`);

  // Positive control 2: layered material with damping brackets its active segment and settles tightly.
  let layeredReads: number = 0;
  const layered: ILooseRule = {
    ...RULE,
    layers: LAYERS,
    get ratio(): number {
      ++layeredReads;
      return 0.5;
    },
  };
  const layeredPush: number = pressDepth(layered, firm, area, 0.1, 0, 1e-4, length);
  assert.ok(layeredPush > 0);
  const layeredOwn: number = 0.1 - layeredPush * 1e-4;
  const layeredMatter = pressMatter(layered, firm, { area, part: 1 }, layeredOwn);
  const layeredLate: number = readRunOut(layered, layeredMatter.first, layeredOwn, (length * length) / 1e-4, layeredMatter.force / layeredOwn);
  const layeredExpected: number = easePress(layeredMatter.force, 1 / layeredMatter.give, layeredOwn, layeredOwn / length, layeredLate, length).press;
  assert.ok(Math.abs(layeredExpected * 1e-4 - layeredPush * 1e-4) <= 2e-6 * 0.1);
  assert.ok(layeredReads <= 10, `layered damped solve took ${layeredReads} reads`);
});

test("certifies affine root residual, falls back cleanly across asymmetric damped caps, and honors give=null with sides (#7983)", (): void => {
  const firm: number = 1e-7;
  const area: number = 0.5;
  const length: number = 1 / 480;

  /** Independent 80-step bisection reference of `press(own) * light - (depth - own) = 0`. */
  function bisectReference(
    rule: ILooseRule,
    depth: number,
    begun: number,
    light: number,
  ): number {
    const res = (own: number): number => {
      if (own <= 0) return -depth;
      const { force, give, first } = pressMatter(rule, firm, { area, part: 1 }, own);
      if (force <= 0) return -(depth - own);
      const late: number = readRunOut(rule, first, own, (length * length) / light, force / own);
      const p: number = easePress(force, 1 / give, own, (own - begun) / length, late, length).press;
      return p * light - (depth - own);
    };
    let lo: number = 0;
    let hi: number = depth;
    for (let k: number = 0; k < 80; ++k) {
      const mid: number = 0.5 * (lo + hi);
      if (res(mid) <= 0) lo = mid;
      else hi = mid;
    }
    return (depth - 0.5 * (lo + hi)) / light;
  }

  // Asymmetric damped two-side cap: side 0 caps early at 5e-4 m with high damping (0.08 s),
  // side 1 caps at 4e-3 m with light damping (0.004 s). Crossing cap0 forces bracket fallback.
  const asymmetricCap: ILooseRule = {
    ...RULE,
    give: 5e-5,
    ratio: 0.4,
    sides: [
      { compliance: 1e-5, most: 5e-4, damping: 0.08 },
      { compliance: 4e-5, most: 4e-3, damping: 0.004 },
    ],
  };
  for (const [depth, begun, light, tol] of [
    [2e-4, 0, 1e-5, 1e-10],        // below cap0 -> affine shortcut certified within tight tol
    [0.015, 0, 1e-5, 1e-10],       // crosses cap0 & cap1 while loading -> bracket fallback
    [0.015, 0.025, 1e-5, 1e-10],   // unloading across cap -> bracket fallback
    [0.04, 0.002, 1e-4, 1e-10],    // deep above both caps -> firm tail bracket fallback
  ] as const) {
    const push: number = pressDepth(asymmetricCap, firm, area, depth, begun, light, length, tol);
    const ref: number = bisectReference(asymmetricCap, depth, begun, light);
    assert.ok(
      Math.abs((push - ref) * light) <= Math.max(2 * tol, 1e-12 * depth),
      `depth=${depth} begun=${begun}: push=${push} vs bisect ref=${ref}`,
    );
  }

  // Firm contract: when rule.give === null and layers is empty, !isSoft returns exact depth / light
  // even if sides metadata is attached.
  const nullGiveWithSides: ILooseRule = {
    ...RULE,
    give: null,
    ratio: 0.25,
    sides: [
      { compliance: 1e-5, most: 5e-4, damping: 0.02 },
      { compliance: 4e-5, most: 4e-3, damping: 0.02 },
    ],
  };
  assert.equal(pressDepth(nullGiveWithSides, firm, area, 0.002, 0.001, 1e-5, length, 1e-11), 200);
});
