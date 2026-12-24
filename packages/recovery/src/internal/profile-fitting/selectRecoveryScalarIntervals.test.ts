import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { selectRecoveryScalarIntervals } from "./selectRecoveryScalarIntervals";

describe("selectRecoveryScalarIntervals", (): void => {
  const levels: readonly number[] = [0, 10, 20, 30];
  const priority: readonly number[] = [2, 0, 1];

  test("retains the prioritized slabs that overlap the window by positive length", (): void => {
    assert.deepEqual(
      selectRecoveryScalarIntervals(levels, priority, { lowerMm: 5, upperMm: 15 }),
      {
        intervals: [0, 1],
        windowMm: [5, 15],
        wholeSlabBoundsMm: [0, 20],
        excludedIntervals: 1,
      },
    );
    // Slab 1 ends and slab 2 starts exactly at the window's edges, overlapping by no length.
    assert.deepEqual(
      selectRecoveryScalarIntervals(levels, priority, { lowerMm: 20, upperMm: 30 }).intervals,
      [2],
    );
  });

  test("reports no bounds when the window misses every slab", (): void => {
    assert.deepEqual(
      selectRecoveryScalarIntervals(levels, priority, { lowerMm: 30, upperMm: 40 }),
      {
        intervals: [],
        windowMm: [30, 40],
        wholeSlabBoundsMm: null,
        excludedIntervals: 3,
      },
    );
  });

  test("keeps every slab in priority order without a window", (): void => {
    assert.deepEqual(selectRecoveryScalarIntervals(levels, priority), {
      intervals: [2, 0, 1],
      windowMm: null,
      wholeSlabBoundsMm: [0, 30],
      excludedIntervals: 0,
    });
  });

  test("reads levels, orders and windows with the one meaning they can have, and tells it", (): void => {
    const cases: [Parameters<typeof selectRecoveryScalarIntervals>, Parameters<typeof selectRecoveryScalarIntervals>, string][] = [
      [[[20, 0, 10, 10, 30], priority], [levels, priority], "$input.levelsMm"],
      // An order that repeats a slab, names a foreign one or leaves some out.
      [[levels, [2, 2, 0]], [levels, [2, 0, 1]], "$input.order"],
      [[levels, [3, 1, -1, 0.5]], [levels, [1, 0, 2]], "$input.order"],
      [[levels, []], [levels, [0, 1, 2]], "$input.order"],
      [[levels, priority, { lowerMm: 15, upperMm: 5 }], [levels, priority, { lowerMm: 5, upperMm: 15 }], "$input.windowMm"],
      [[levels, priority, { lowerMm: 5, upperMm: 5 }], [levels, priority], "$input.windowMm"],
    ];
    for (const [given, meant, path] of cases) {
      const { findings, ...selection } = selectRecoveryScalarIntervals(...given);
      assert.deepEqual(selection, selectRecoveryScalarIntervals(...meant), path);
      assert.deepEqual(findings?.map((finding) => finding.path), [path]);
    }
    assert.equal(selectRecoveryScalarIntervals(levels, priority).findings, undefined);
  });

  test("refuses levels that bound no slab", (): void => {
    for (const none of [[], [0], [5, 5]])
      assert.throws(() => selectRecoveryScalarIntervals(none, []), /Two different scalar levels are required/u);
  });
});
