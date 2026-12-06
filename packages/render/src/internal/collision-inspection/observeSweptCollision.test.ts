import type { IAutoMovieInspectionDiagnostics, IAutoMovieSceneCollision } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IObserveSweptCollisionProps } from "./IObserveSweptCollisionProps";
import type { ISweptCollisionBudget } from "./ISweptCollisionBudget";
import { observeSweptCollision } from "./observeSweptCollision";

describe("observeSweptCollision", (): void => {
  const cord: IAutoMovieSceneCollision.IGroup = { id: "cord-z", kind: "deformable-body" };
  /** Two cords and a rigid assembly; one cord owns two parts. */
  const groups: IAutoMovieSceneCollision.IGroup[] = [
    cord,
    { id: "rigid", kind: "rigid-assembly" },
    { id: "cord-a", kind: "deformable-body" },
    cord,
  ];
  /** Separated envelopes, one per group entry. */
  const parts: IAutoMovieSceneCollision.IPart[] = groups.map(
    (group: IAutoMovieSceneCollision.IGroup, index: number): IAutoMovieSceneCollision.IPart => ({
      id: `part-${index}`,
      group,
      geometry: {
        kind: "envelope",
        bounds: { min: { x: index * 3, y: 0, z: 0 }, max: { x: index * 3 + 1, y: 1, z: 1 } },
      },
    }),
  );

  /** The rows one layer reports and the interval work left after observing it. */
  function observe(sweeps: IObserveSweptCollisionProps["sweeps"]): [unknown[], ISweptCollisionBudget] {
    const rows: unknown[] = [];
    const budget: ISweptCollisionBudget = { sweptCells: 16 };
    const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
    observeSweptCollision({
      sweeps,
      allowances: [],
      parts,
      exclusions: new Map(),
      give: (): number => 0,
      budget,
      key: (...path: string[]): string => ["main", ...path].join("/"),
      report: (identity, status, reason, required, location): void => {
        rows.push([identity, status, reason, required, location]);
      },
      findings,
    });
    assert.deepEqual(findings, []);
    return [rows, budget];
  }

  test("discloses the layer and each deformable body once when no cells are certified", (): void => {
    const [rows, budget] = observe(undefined);
    assert.deepEqual(rows, [
      ["main/sweeps", "unsupported", "no-certified-motion-cells", false, { basis: "swept" }],
      ["main/sweeps/cord-z", "unsupported", "uncertified-cord-motion", false, { basis: "swept" }],
      ["main/sweeps/cord-a", "unsupported", "uncertified-cord-motion", false, { basis: "swept" }],
    ]);
    assert.equal(budget.sweptCells, 16);
  });

  test("reports nothing and spends no interval work for an explicitly empty cell list", (): void => {
    const [rows, budget] = observe([]);
    assert.deepEqual(rows, []);
    assert.equal(budget.sweptCells, 16);
  });
});
