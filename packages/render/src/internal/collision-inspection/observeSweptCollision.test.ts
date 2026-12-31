import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionDiagnostics, IAutoMovieSceneCollision } from "@automovie/interface";

import type { IObserveSweptCollisionProps } from "./IObserveSweptCollisionProps";
import type { ISweptCollisionBudget } from "./ISweptCollisionBudget";
import { observeSweptCollision } from "./observeSweptCollision";

describe("observeSweptCollision", (): void => {
  test.each([8, 16])("indexes unrelated local and film windows once across %i cells", (count): void => {
    let reads: number = 0;
    const unrelated = (i: number): IAutoMovieSceneCollision.IAllowance => ({
      get first(): string { ++reads; return "other-" + i; },
      second: "b", startSeconds: 0, endSeconds: 100, maxPenetration: 0.1,
    });
    const other = Array.from({ length: 2 * count }, (_, i) => unrelated(i));
    const zero = { x: 0, y: 0, z: 0 };
    const place = { position: zero, rotation: { ...zero, w: 1 } };
    const ball = {
      solids: [{ kind: "sphere" as const, id: "ball", material: "stone", radius: 0.1, transform: place }],
      place, shift: zero, turn: zero, basis: "displayed" as const,
    };
    const rows: string[] = [];
    const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
    observeSweptCollision({
      sweeps: Array.from({ length: count }, (_, i) => ({
        paths: ["b", "a"] as const, filmOffset: 10,
        props: {
          first: ball, second: { ...ball, place: { ...place, position: { ...zero, x: 1 } } },
          startSeconds: i, endSeconds: i + 0.5, maxIntervals: 10, tolerance: 0.001,
        },
      })),
      allowances: [...other, { first: "b", second: "a", startSeconds: 0.25, endSeconds: 0.5, maxPenetration: 0.1 }],
      filmContactAllowances: [...other.map((_, i) => unrelated(i + other.length)),
        { first: "a", second: "b", startSeconds: 11.25, endSeconds: 12.5, endInclusive: true, maxPenetration: 0.05 }],
      parts: [], exclusions: new Map(), give: () => 0, budget: { sweptCells: null },
      key: (...path) => path.join("/"), findings,
      report: (identity, status, reason) => rows.push(identity + ":" + (status === "checked" ? status : reason)),
    });
    assert.deepEqual(findings, []);
    assert.deepEqual(rows, Array.from({ length: count }, (_, i) =>
      "sweep/a/b/" + i + ":" + (i < 2 ? "allowance-boundary-inside-cell" : "checked")));
    assert.ok(reads <= 2 * other.length, String(reads));
  });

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

  test("discloses the layer once, whatever its bodies are, when no cells are certified", (): void => {
    const [rows, budget] = observe(undefined);
    assert.deepEqual(rows, [
      ["main/sweeps", "unsupported", "no-certified-motion-cells", false, { basis: "swept" }],
    ]);
    assert.equal(budget.sweptCells, 16);
  });

  test("reports nothing and spends no interval work for an explicitly empty cell list", (): void => {
    const [rows, budget] = observe([]);
    assert.deepEqual(rows, []);
    assert.equal(budget.sweptCells, 16);
  });
});
