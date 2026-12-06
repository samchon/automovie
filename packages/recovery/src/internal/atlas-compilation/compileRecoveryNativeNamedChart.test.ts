import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryEventChartInput,
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryFieldComplexPolicy,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compileRecoveryNativeNamedChart } from "./compileRecoveryNativeNamedChart";

describe("compileRecoveryNativeNamedChart", (): void => {
  const policy: IAutoMovieRecoveryFieldComplexPolicy = {
    maxCharts: 1,
    maxNativeOwners: 4,
    maxTotalPatches: 1,
    maxPatches: 1,
    maxCells: 32,
    maxVertices: 96,
    toleranceMm: 0.01,
  };
  /** A straight cubic from a to b with controls at thirds, named by its location. */
  function arc(authority: string, ax: number, ay: number, bx: number, by: number): IAutoMovieRecoveryEventCurveArc {
    const point = (i: number): AutoMovieVector3Tuple => [ax + ((bx - ax) * i) / 3, ay + ((by - ay) * i) / 3, 0];
    return {
      id: authority,
      closed: false,
      pieces: [
        {
          width: 1,
          source: {
            authority,
            endpointAuthorities: [`endpoint:${ax}:${ay}`, `endpoint:${bx}:${by}`],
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
        },
      ],
    };
  }
  /** A 3 mm square bounded by four straight native cubics. */
  function square(winding: 1 | -1 = 1): IAutoMovieRecoveryEventChartInput {
    return {
      id: "square",
      winding,
      chart: {
        bottom: arc("bottom", 0, 0, 3, 0),
        top: arc("top", 0, 3, 3, 3),
        left: arc("left", 0, 0, 0, 3),
        right: arc("right", 3, 0, 3, 3),
      },
    };
  }

  test("owns each native cubic once and welds its named endpoints to the patch corners", (): void => {
    const result = compileRecoveryNativeNamedChart(square(), policy);
    assert.ok(result.complete);
    assert.deepEqual([result.representation, result.chartDirectionU], ["native-parent-local-partial-bindings-v1", 1]);
    const [patch] = result.recipe.patches;
    assert.ok(patch !== undefined);
    // Sixteen patch controls plus the two interior controls of each of four native cubics;
    // the native ends weld onto the four patch corners.
    assert.equal(result.recipe.controls.length, 16 + 4 * 2);
    const owners = result.recipe.boundaryAuthorities ?? [];
    assert.deepEqual(owners.map((owner) => owner.id).sort(), ["bottom", "left", "right", "top"]);
    const chart: IAutoMovieRecoveryEventChartInput["chart"] = square().chart;
    const sides: Record<string, IAutoMovieRecoveryEventCurveArc> = { bottom: chart.bottom, top: chart.top, left: chart.left, right: chart.right };
    for (const owner of owners) {
      const source: IAutoMovieRecoveryEventCurveArc | undefined = sides[owner.id];
      assert.ok(source !== undefined, owner.id);
      const expected: IAutoMovieVector3[] = source.pieces[0].source.curve.spans[0].map(
        (p: Readonly<AutoMovieVector3Tuple>): IAutoMovieVector3 => ({ x: p[0] * 0.001, y: p[1] * 0.001, z: p[2] * 0.001 }),
      );
      const actual: IAutoMovieVector3[] = owner.controlIds.map((id: number): IAutoMovieVector3 => result.recipe.controls[id]);
      assert.deepEqual(actual, expected, owner.id);
    }
    assert.deepEqual(
      result.endpointControlOwners.map((owner) => owner.controlId).sort((a: number, b: number): number => a - b),
      [patch.controlIds[0], patch.controlIds[3], patch.controlIds[12], patch.controlIds[15]].sort((a: number, b: number): number => a - b),
    );
    assert.deepEqual(
      (result.recipe.boundaryBindings ?? []).map((binding) => [binding.side, binding.start, binding.end]).sort(),
      [[0, 0, 1], [1, 0, 1], [2, 0, 1], [3, 0, 1]],
    );
  });

  test("reverses the u direction of a clockwise chart's bindings", (): void => {
    const result = compileRecoveryNativeNamedChart(square(-1), policy);
    assert.ok(result.complete);
    assert.equal(result.chartDirectionU, -1);
    // Rows along u run backwards; the two u-end columns trade sides.
    assert.deepEqual(
      (result.recipe.boundaryBindings ?? []).map((binding) => [binding.side, binding.start, binding.end]).sort(),
      [[0, 1, 0], [1, 0, 1], [2, 1, 0], [3, 0, 1]],
    );
  });

  test("refuses one authority published with two coefficient nets", (): void => {
    const chart = square();
    const renamed: IAutoMovieRecoveryEventChartInput = {
      ...chart,
      chart: { ...chart.chart, top: { ...chart.chart.top, pieces: [{ ...chart.chart.top.pieces[0], source: { ...chart.chart.top.pieces[0].source, authority: "bottom" } }] } },
    };
    // The event domain sees the two restricted nets first and refuses them by their shared authority.
    assert.throws(
      () => compileRecoveryNativeNamedChart(renamed, policy),
      /^Error: Distinct cubic coefficients claim one chart boundary authority: bottom\.restricted\.0:1$/u,
    );
  });
});
