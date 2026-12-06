import type {
  IAutoMovieMeshCriticalVertex,
  IAutoMovieRecoveryMeshSections,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryCriticalBrackets } from "./prepareRecoveryCriticalBrackets";

describe("prepareRecoveryCriticalBrackets", (): void => {
  function event(patch: Partial<IAutoMovieMeshCriticalVertex> = {}): IAutoMovieMeshCriticalVertex {
    return { level: 1.5, vertex: 7, p: [0, 0, 1.5], lower: 0, upper: 1, flat: false, manifold: true, ...patch };
  }

  function bracket(
    criticals: IAutoMovieMeshCriticalVertex[],
    heights: readonly number[],
    stepMm: number,
    levels: Set<number>,
  ) {
    const diagnostics: string[] = [];
    const gaps: IAutoMovieRecoveryMeshSections["topologyGaps"] = [];
    const result = prepareRecoveryCriticalBrackets(criticals, heights, stepMm, levels, diagnostics, gaps);
    return { ...result, diagnostics, gaps };
  }

  const heights: number[] = [0, 1, 1.5, 3];

  test("swaps a simple critical level for a bracket a hundredth of a step wide", (): void => {
    const levels: Set<number> = new Set([1.5]);
    const simple = bracket([event()], heights, 1, levels);
    assert.equal(simple.bracketed.length, 1);
    assert.ok(Math.abs(simple.bracketed[0]!.before - 1.49) <= 1e-12);
    assert.ok(Math.abs(simple.bracketed[0]!.after - 1.51) <= 1e-12);
    assert.deepEqual([...levels].sort((a, b) => a - b), [simple.bracketed[0]!.before, simple.bracketed[0]!.after]);
    assert.equal(simple.unsupportedVertices.size, 0);
    assert.deepEqual(simple.diagnostics, []);
    assert.deepEqual(simple.gaps, []);
  });

  test("narrows the bracket to a quarter of the gap to the neighbouring heights", (): void => {
    // The nearest height below 1.5 is 1.48, so the half-width is (1.5 - 1.48) / 4 = 0.005, under 1 / 100.
    const near = bracket([event()], [0, 1.48, 1.5, 3], 1, new Set());
    assert.ok(Math.abs(near.bracketed[0]!.before - 1.495) <= 1e-12);
    assert.ok(Math.abs(near.bracketed[0]!.after - 1.505) <= 1e-12);
  });

  test("marks plateaus, unqualified links and higher-order links unsupported", (): void => {
    const cases: readonly [Partial<IAutoMovieMeshCriticalVertex>, string][] = [
      [{ flat: true }, "Unresolved plateau at 1.5 mm"],
      [{ manifold: false }, "Unresolved unqualified non-cycle link at 1.5 mm"],
      [{ lower: 2, upper: 1 }, "Unresolved higher-order critical link at 1.5 mm"],
    ];
    for (const [patch, reason] of cases) {
      const marked = bracket([event(patch)], heights, 1, new Set());
      assert.deepEqual([...marked.unsupportedVertices], [7]);
      assert.deepEqual(marked.diagnostics, [reason]);
      assert.equal(marked.gaps.length, 1);
      assert.equal(marked.gaps[0]!.reason, reason);
      assert.equal(marked.bracketed.length, 1);
    }
    for (const patch of [{ lower: 1, upper: 0 }, { lower: 2, upper: 2 }])
      assert.equal(bracket([event(patch)], heights, 1, new Set()).unsupportedVertices.size, 0);
  });

  test("refuses to bracket a critical level it cannot separate from its neighbours", (): void => {
    const levels: Set<number> = new Set([1.5]);
    const tight = bracket([event()], heights, 1e-7, levels);
    assert.deepEqual(tight.bracketed, []);
    assert.deepEqual([...tight.unsupportedVertices], [7]);
    assert.deepEqual(tight.diagnostics, ["Unresolved critical precision at 1.5 mm"]);
    assert.equal(tight.gaps.length, 1);
    assert.deepEqual([...levels], [1.5]);
  });

  test("drops nominal stations inside a bracket", (): void => {
    const levels: Set<number> = new Set([1, 1.495, 1.505, 2]);
    const swapped = bracket([event()], heights, 1, levels);
    const { before, after } = swapped.bracketed[0]!;
    assert.deepEqual([...levels].sort((a, b) => a - b), [1, before, after, 2]);
  });
});
