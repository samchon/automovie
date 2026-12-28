import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { planInspectorRows } from "./planInspectorRows";
import { prepareInspectorRowOffsets } from "./prepareInspectorRowOffsets";
import { selectInspectorRows } from "./selectInspectorRows";

describe("planInspectorRows", (): void => {
  test("draws the rows in view and one view before and after", (): void => {
    const heights: number[] = new Array<number>(1000).fill(20);
    const plan = planInspectorRows({ heights, top: 10_000, view: 400, anchor: null });
    assert.deepEqual([plan.first, plan.end], [480, 541]);
    assert.equal(plan.before, 480 * 20);
    assert.equal(plan.before + (plan.end - plan.first) * 20 + plan.after, 20_000);
    assert.deepEqual(plan.anchor, { index: 500, within: 0 });
  });

  test("reaches the first and the last row", (): void => {
    const heights: number[] = new Array<number>(1000).fill(20);
    assert.equal(planInspectorRows({ heights, top: 0, view: 400, anchor: null }).first, 0);
    const last = planInspectorRows({ heights, top: 19_600, view: 400, anchor: null });
    assert.equal(last.end, 1000);
    assert.equal(last.after, 0);
  });

  test("counts an unmeasured row as the mean of the measured ones", (): void => {
    const plan = planInspectorRows({
      heights: [10, 30, undefined, undefined],
      top: 0,
      view: 5,
      anchor: null,
    });
    assert.deepEqual([plan.first, plan.end, plan.after], [0, 2, 40]);
  });

  test("draws few rows before any is measured", (): void => {
    const plan = planInspectorRows({
      heights: new Array<undefined>(1000).fill(undefined),
      top: 0,
      view: 800,
      anchor: null,
    });
    assert.ok(plan.end - plan.first <= 3);
  });

  test("keeps the row being read in place when rows come before it", (): void => {
    const heights: number[] = new Array<number>(1000).fill(20);
    const read = planInspectorRows({ heights, top: 6_005, view: 400, anchor: null });
    assert.deepEqual(read.anchor, { index: 300, within: 5 });
    const grown = planInspectorRows({
      heights: [50, ...heights],
      top: 6_005,
      view: 400,
      anchor: { index: 301, within: 5 },
    });
    assert.equal(grown.top, 6_055);
    assert.deepEqual(grown.anchor, { index: 301, within: 5 });
  });

  test("plans nothing for no rows", (): void => {
    const plan = planInspectorRows({ heights: [], top: 0, view: 400, anchor: null });
    assert.deepEqual([plan.first, plan.end, plan.before, plan.after], [0, 0, 0, 0]);
  });

  test("reuses prepared cumulative offsets across repeated scroll queries", (): void => {
    const raw: number[] = new Array<number>(500).fill(24);
    let heightReads: number = 0;
    const countedHeights = new Proxy(raw, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++heightReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const offsets = prepareInspectorRowOffsets(countedHeights, 400);
    const preparedReads: number = heightReads;
    // At a row boundary, show 17 rows above and 34 below the anchor.
    for (const [top, first, end, before, after, index] of [
      [0, 0, 34, 0, 11_184, 0],
      [1_200, 33, 84, 792, 9_984, 50],
      [4_800, 183, 234, 4_392, 6_384, 200],
      [9_600, 383, 434, 9_192, 1_584, 400],
    ] as const) {
      const expected = {
        first, end, before, after, top,
        anchor: top === 0 ? null : { index, within: 0 },
      };
      assert.deepEqual(selectInspectorRows(offsets, top, 400, null), expected);
      assert.deepEqual(planInspectorRows({ heights: raw, top, view: 400, anchor: null }), expected);
    }
    assert.equal(heightReads, preparedReads);
  });
});
