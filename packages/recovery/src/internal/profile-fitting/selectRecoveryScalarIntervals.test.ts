import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

  test("refuses unordered levels, invalid saved interval priorities and empty windows", (): void => {
    const invalid: readonly [() => unknown, RegExp][] = [
      [() => selectRecoveryScalarIntervals([0, 10, 5], [0, 1]), /Increasing scalar levels are required/u],
      [() => selectRecoveryScalarIntervals([0], []), /Increasing scalar levels are required/u],
      [() => selectRecoveryScalarIntervals([0, 10, 20], [0, 0]), /complete saved-interval permutation/u],
      [() => selectRecoveryScalarIntervals([0, 10, 20], [2, 1]), /complete saved-interval permutation/u],
      [() => selectRecoveryScalarIntervals([0, 10, 20], [0]), /complete saved-interval permutation/u],
      [
        () => selectRecoveryScalarIntervals([0, 10, 20], [0, 1], { lowerMm: 5, upperMm: 5 }),
        /increasing physical scalar window/u,
      ],
    ];
    for (const [select, diagnostic] of invalid) assert.throws(select, diagnostic);
  });
});
