import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseLayer } from "./ILooseLayer";
import type { ILooseRule } from "./ILooseRule";
import { pressDepth } from "./pressDepth";
import { pressMatter } from "./pressMatter";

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
  assert.ok(most <= 24, `${most} readings`);
});

test("nothing is pushed that does not overlap, and nothing is left between two firm sides", (): void => {
  assert.equal(pressDepth({ ...RULE, give: 1e-5 }, 1e-7, 1, 0, 0, 1e-3, 1 / 480), 0);
  assert.equal(pressDepth(RULE, 1e-7, 1, 0.002, 0, 1e-3, 1 / 480), 2);
});
