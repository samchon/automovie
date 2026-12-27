import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryEventChartInput,
  IAutoMovieRecoveryEventCompilationPolicy,
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurvePiece,
} from "../contracts";

import { compileRecoveryEventDomain } from "./compileRecoveryEventDomain";

describe("compileRecoveryEventDomain", (): void => {
  const policy: IAutoMovieRecoveryEventCompilationPolicy = {
    maxPatches: 2,
    maxCells: 32,
    maxVertices: 96,
    toleranceMm: 0.01,
  };
  /** One straight cubic piece from a to b with controls at thirds. */
  function piece(authority: string, a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): IAutoMovieRecoveryEventCurvePiece {
    const point = (i: number): AutoMovieVector3Tuple => [a[0] + ((b[0] - a[0]) * i) / 3, a[1] + ((b[1] - a[1]) * i) / 3, 0];
    return {
      width: 1,
      source: {
        authority,
        endpointAuthorities: [`endpoint:${a[0]}:${a[1]}`, `endpoint:${b[0]}:${b[1]}`],
        start: 0,
        end: 1,
        curve: {
          type: "cubicBezier",
          name: authority,
          closed: false,
          unit: "mm",
          phaseUnit: "mm",
          phaseIntervals: [3],
          spans: [[point(0), point(1), point(2), point(3)]],
        },
      },
    };
  }
  function arc(id: string, ...pieces: IAutoMovieRecoveryEventCurvePiece[]): IAutoMovieRecoveryEventCurveArc {
    return { id, closed: false, pieces };
  }
  /** A 3 mm square; a split bottom adds the knot u = 1/2. */
  function square(split: boolean, winding: 1 | -1 = 1): IAutoMovieRecoveryEventChartInput {
    return {
      id: "square",
      winding,
      chart: {
        bottom: split
          ? arc("bottom", piece("bottom.a", [0, 0, 0], [1.5, 0, 0]), piece("bottom.b", [1.5, 0, 0], [3, 0, 0]))
          : arc("bottom", piece("bottom", [0, 0, 0], [3, 0, 0])),
        top: arc("top", piece("top", [0, 3, 0], [3, 3, 0])),
        left: arc("left", piece("left", [0, 0, 0], [0, 3, 0])),
        right: arc("right", piece("right", [3, 0, 0], [3, 3, 0])),
      },
    };
  }

  test("reproduces the bilinear square in one Coons patch whose sides own the source nets", (): void => {
    const result = compileRecoveryEventDomain(square(false), policy);
    assert.ok(result.complete);
    assert.deepEqual([result.u, result.v, result.maximumConstructedSharedEndpointDifferenceMm], [[0, 1], [0, 1], 0]);
    const [patch] = result.recipe.patches;
    assert.ok(patch !== undefined);
    assert.equal(patch.id, "square.u0.v0");
    // Coons interpolation reproduces a bilinear surface: control (x, y) sits at (x, y, 0) mm.
    patch.controlIds.forEach((id: number, slot: number): void => {
      const control = result.recipe.controls[id];
      assert.ok(control !== undefined);
      const x: number = slot % 4;
      const y: number = Math.floor(slot / 4);
      assert.ok(Math.hypot(control.x - x * 0.001, control.y - y * 0.001, control.z) <= 1e-18, `slot ${slot}`);
    });
    // Sixteen constructed controls, then each side's two interiors and the four named corners.
    assert.equal(result.recipe.controls.length, 16 + 4 * 2 + 4);
    assert.deepEqual(
      (result.recipe.boundaryAuthorities ?? []).map((owner) => owner.id),
      ["bottom.restricted.0:1", "top.restricted.0:1", "left.restricted.0:1", "right.restricted.0:1"],
    );
    assert.deepEqual(
      (result.recipe.boundaryBindings ?? []).map((binding) => [binding.side, binding.start, binding.end]),
      [[0, 0, 1], [2, 0, 1], [3, 0, 1], [1, 0, 1]],
    );
    assert.deepEqual(result.sourcePieces.map((source) => source.chart), [[0, 1, 0, 1]]);
    // Nothing was compared with an observation, so no fit is claimed or denied.
    assert.equal(result.recipe.sourceFit, undefined);
    assert.equal(result.recipe.tolerance, 0.01 * 0.001);
  });

  test("welds the shared interior column of two cells to one authority", (): void => {
    const result = compileRecoveryEventDomain(square(true), policy);
    assert.ok(result.complete);
    assert.deepEqual(result.u, [0, 0.5, 1]);
    const [first, second] = result.recipe.patches;
    assert.ok(first !== undefined && second !== undefined);
    // The right column of the first cell is the left column of the second.
    assert.deepEqual([3, 7, 11, 15].map((slot: number) => first.controlIds[slot]), [0, 4, 8, 12].map((slot: number) => second.controlIds[slot]));
    const interior = (result.recipe.boundaryBindings ?? []).filter((binding) => binding.authority === "square.vertical.1.0");
    assert.deepEqual(interior.map((binding) => [binding.patch, binding.side]), [["square.u0.v0", 1], ["square.u1.v0", 3]]);
    assert.ok((result.recipe.boundaryAuthorities ?? []).some((owner) => owner.id === "top.restricted.0:0.5"));
  });

  test("mirrors each row and trades the u-end sides of a clockwise chart", (): void => {
    const forward = compileRecoveryEventDomain(square(false), policy);
    const backward = compileRecoveryEventDomain(square(false, -1), policy);
    assert.ok(forward.complete && backward.complete);
    const [a] = forward.recipe.patches;
    const [b] = backward.recipe.patches;
    assert.ok(a !== undefined && b !== undefined);
    assert.deepEqual(b.controlIds, [0, 1, 2, 3].flatMap((row: number): number[] => a.controlIds.slice(4 * row, 4 * row + 4).reverse()));
    assert.deepEqual(
      (backward.recipe.boundaryBindings ?? []).map((binding) => [binding.side, binding.start, binding.end]),
      [[0, 1, 0], [2, 1, 0], [1, 0, 1], [3, 0, 1]],
    );
  });

  test("reports an exhausted patch budget without building", (): void => {
    assert.deepEqual(compileRecoveryEventDomain(square(true), { ...policy, maxPatches: 1 }), {
      complete: false,
      reason: "chart-patch-budget",
      requiredPatches: 2,
    });
  });

  test("compiles with an assumed limit and tolerance where the given one has no meaning", (): void => {
    // 1e-321 mm is subnormal and its metre value underflows to zero.
    const result = compileRecoveryEventDomain(square(false), { ...policy, maxCells: 0, toleranceMm: 1e-321 });
    assert.ok(result.complete);
    assert.equal(result.recipe.tolerance, 0.001);
    assert.deepEqual(result.findings?.map((finding) => [finding.path, finding.value]), [["$policy.maxCells", 0], ["$policy.toleranceMm", 1e-321]]);
    assert.deepEqual(result.recipe.patches, (compileRecoveryEventDomain(square(false), policy) as typeof result).recipe.patches);
  });

  test("refuses unnamed charts and open corners", (): void => {
    assert.throws(() => compileRecoveryEventDomain({ ...square(false), id: " " }, policy), /named oriented chart/u);
    const chart = square(false);
    const open: IAutoMovieRecoveryEventChartInput = {
      ...chart,
      chart: { ...chart.chart, right: arc("right", piece("right", [3, 0.5, 0], [3, 3, 0])) },
    };
    assert.throws(() => compileRecoveryEventDomain(open, policy), /^Error: Chart corners require one exact endpoint authority$/u);
  });
});
