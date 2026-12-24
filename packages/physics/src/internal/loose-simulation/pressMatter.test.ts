import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseSide } from "./ILooseSide";
import { easePress } from "./easePress";
import { pressMatter } from "./pressMatter";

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
