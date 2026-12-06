import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryEventChartInput,
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryFieldComplexPolicy,
} from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assembleRecoveryFieldComplex } from "./assembleRecoveryFieldComplex";
import { compileRecoveryNativeNamedChart } from "./compileRecoveryNativeNamedChart";

const POLICY: IAutoMovieRecoveryFieldComplexPolicy = {
  maxCharts: 2,
  maxNativeOwners: 7,
  maxTotalPatches: 2,
  maxPatches: 1,
  maxCells: 32,
  maxVertices: 96,
  toleranceMm: 0.01,
};

test("binds a planar native chart's named endpoints to actual patch corners", (): void => {
  const result = compileRecoveryNativeNamedChart(planarChart("left", 0), POLICY);
  assert.equal(result.complete, true);
  if (!result.complete) throw new Error("Expected the planar chart to compile");
  const patch = result.recipe.patches[0]!;
  assert.deepStrictEqual(
    result.endpointControlOwners,
    [
      { id: "endpoint:0:0", controlId: patch.controlIds[0] },
      { id: "endpoint:3:0", controlId: patch.controlIds[3] },
      { id: "endpoint:0:3", controlId: patch.controlIds[12] },
      { id: "endpoint:3:3", controlId: patch.controlIds[15] },
    ],
  );
  assert.deepStrictEqual(result.recipe.controls[patch.controlIds[15]!], {
    x: 0.003,
    y: 0.003,
    z: 0,
  });
});

test("compacts two charts through one shared physical edge and its endpoint controls", (): void => {
  const result = assembleRecoveryFieldComplex(
    {
      id: "flat-strip",
      charts: [planarChart("left", 0), planarChart("right", 3)],
      observationComplete: true,
    },
    POLICY,
  );
  assert.equal(result.coverageComplete, true);
  assert.deepStrictEqual(result.unsupported, []);
  assert.equal(result.counts.compiledCharts, 2);
  assert.equal(result.counts.patches, 2);
  assert.equal(result.counts.sharedCubicAuthorities, 7);
  const [left, right] = result.recipe.patches;
  assert.equal(left!.controlIds[3], right!.controlIds[0]);
  assert.equal(left!.controlIds[15], right!.controlIds[12]);
  const shared = result.recipe.boundaryAuthorities?.find(
    (authority) => authority.id === "vertical:3",
  );
  assert.ok(shared);
  assert.deepStrictEqual(
    shared.controlIds.map((id: number) => result.recipe.controls[id]),
    [
      { x: 0.003, y: 0, z: 0 },
      { x: 0.003, y: 0.001, z: 0 },
      { x: 0.003, y: 0.002, z: 0 },
      { x: 0.003, y: 0.003, z: 0 },
    ],
  );
  assert.deepStrictEqual(
    result.recipe.boundaryBindings
      ?.filter((binding) => binding.authority === "vertical:3")
      .map((binding) => [binding.patch, binding.side]),
    [
      ["left.u0.v0", 1],
      ["right.u0.v0", 3],
    ],
  );
});

/** A 3 mm square with exact straight cubic edges and location-derived names. */
function planarChart(id: string, left: number): IAutoMovieRecoveryEventChartInput {
  const right: number = left + 3;
  function arc(
    authority: string,
    ax: number,
    ay: number,
    bx: number,
    by: number,
  ): IAutoMovieRecoveryEventCurveArc {
    const point = (i: number): AutoMovieVector3Tuple => [
      ax + ((bx - ax) * i) / 3,
      ay + ((by - ay) * i) / 3,
      0,
    ];
    return {
      id: authority,
      closed: false,
      pieces: [{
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
      }],
    };
  }
  return {
    id,
    winding: 1,
    chart: {
      bottom: arc(`bottom:${left}`, left, 0, right, 0),
      top: arc(`top:${left}`, left, 3, right, 3),
      left: arc(`vertical:${left}`, left, 0, left, 3),
      right: arc(`vertical:${right}`, right, 0, right, 3),
    },
  };
}
