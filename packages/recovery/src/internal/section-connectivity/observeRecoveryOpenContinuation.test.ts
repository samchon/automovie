import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  AutoMovieCubicBezierControls3,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoverySectionReport,
} from "../contracts";

import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { cutRecoveryMeshLevel } from "../level-sections/cutRecoveryMeshLevel";
import { observeRecoveryOpenContinuation } from "./observeRecoveryOpenContinuation";

const rectangle: IAutoMovieRecoveryInput = {
  verticesMm: [[0, 0, 0], [2, 0, 0], [2, 0, 2], [0, 0, 2]],
  triangles: [[0, 1, 2], [0, 2, 3]],
  axis: [0, 0, 1],
  reference: [1, 0, 0],
  stepMm: 1,
  toleranceMm: 0.01,
  chordToleranceMm: 0.01,
  maxSections: 10,
  maxSpans: 16,
  exactCoordinateAliases: false,
  sourceOrientationSign: 1,
  cornerDegrees: 30,
  sourceIdentity: "rectangle",
  sourceSelectionIdentity: "rectangle-selection",
};

function saved(
  input: IAutoMovieRecoveryInput,
  matchesSourceOrder: boolean,
  stations: readonly number[] = [1 / 2, 3 / 2],
): IAutoMovieRecoveryMeshSections {
  const { verticesMm: _vertices, triangles: _triangles, ...policy } = input;
  const reports = stations.map((z): IAutoMovieRecoverySectionReport => {
    const span: AutoMovieCubicBezierControls3 = [[2, 0, z], [4 / 3, 0, z], [2 / 3, 0, z], [0, 0, z]];
    const controls: AutoMovieCubicBezierControls3 = matchesSourceOrder
      ? span
      : [span[3], span[2], span[1], span[0]];
    return {
      coordinateMm: z,
      fits: [],
      open: [{
        curve: {
          type: "cubicBezier",
          name: ["section", z, "contour", 0].join("."),
          closed: false,
          unit: "mm",
          phaseUnit: "mm",
          phaseIntervals: [2],
          spans: [controls],
        },
        sampleMaximumMm: 0,
        polylineUpperEstimateMm: 0,
        toleranceMet: true,
        observationsPerSpan: 2,
        handleFallbacks: 0,
      }],
      isolatedContactsMm: [],
      diagnostics: [],
    };
  });
  return {
    loft: {
      sections: stations.map((coordinateMm) => ({ coordinateMm, loops: [] })),
      events: [],
      intervals: [],
      chordToleranceMm: input.chordToleranceMm,
    },
    reports,
    diagnostics: [],
    topologyGaps: [],
    unconsumedEvents: [],
    policy,
    summary: { observations: 2 * stations.length, spans: stations.length, sections: stations.length, events: 0, aliases: 0 },
  };
}

for (const count of [2, 4])
  test(`reuses the upper cut while matching ${count} saved stations`, (): void => {
    let reads: number = 0;
    const source: IAutoMovieRecoveryInput = {
      ...rectangle,
      triangles: rectangle.triangles.map((triangle) => new Proxy(triangle, {
        get(target, key, receiver): unknown {
          if (key === "map") ++reads;
          return Reflect.get(target, key, receiver);
        },
      })),
    };
    const bundle = saved(rectangle, true,
      count === 2 ? [0.5, 1.5] : [0.25, 0.5, 1.5, 1.75],
    );
    const matched = requireRecoveryValue(observeRecoveryOpenContinuation(source, bundle));
    assert.deepEqual(matched.orientations, Array.from({ length: count }, () => [-1]));
    const initial: number = reads;
    reads = 0;
    const shifted: IAutoMovieRecoveryMeshSections = {
      ...bundle,
      reports: bundle.reports.map((report) => ({
        ...report,
        open: report.open.map((fit) => ({
          ...fit,
          curve: {
            ...fit.curve,
            spans: fit.curve.spans.map((span): AutoMovieCubicBezierControls3 =>
              [[3, 0, report.coordinateMm], span[1], span[2], span[3]],
            ),
          },
        })),
      })),
    };
    const recovery = observeRecoveryOpenContinuation(source, shifted);
    assert.deepEqual(recovery, observeRecoveryOpenContinuation(rectangle, shifted));
    const unresolved = requireRecoveryValue(recovery);
    assert.deepEqual(unresolved.orientations, Array.from({ length: count }, () => [null]));
    assert.equal(unresolved.intervals.length, count - 1);
    // The neighbouring height needs one more face projection per triangle.
    assert.ok(reads - initial <= count * rectangle.triangles.length,
      `${reads - initial} extra face projections`);
  });

test("keeps an inexact endpoint unresolved between two exact cuts", (): void => {
  // At 0.75 mm the crossing on the rising side rounds below the saved endpoint.
  const bundle = saved(rectangle, true, [0.25, 0.75, 1.25, 1.75]);
  const result = requireRecoveryValue(observeRecoveryOpenContinuation(rectangle, bundle));
  assert.deepEqual(result.orientations, [[-1], [null], [-1], [-1]]);
});

test("pairs the two open section lines and applies the registered material-side sign", (): void => {
  const progress: [number, number][] = [];
  // Both faces point toward -Y. A +Z cutting normal gives a +X tangent,
  // opposite the saved path's decreasing X order.
  const expected = [{
    beforeSection: 0,
    afterSection: 1,
    pairs: [{ before: 0, after: 0, reverseAfter: false }],
    unresolved: [],
  }];
  const forward = requireRecoveryValue(observeRecoveryOpenContinuation(
    rectangle,
    saved(rectangle, true),
    (completed, total): void => { progress.push([completed, total]); },
  ));
  assert.deepEqual(forward.intervals, expected);
  assert.deepEqual(forward.orientations, [[-1], [-1]]);
  assert.deepEqual(progress, [[1, 2], [2, 2]]);

  const reversedMaterial: IAutoMovieRecoveryInput = { ...rectangle, sourceOrientationSign: -1 };
  const reversed = requireRecoveryValue(observeRecoveryOpenContinuation(reversedMaterial, saved(reversedMaterial, true)));
  assert.deepEqual(reversed.intervals, expected);
  assert.deepEqual(reversed.orientations, [[1], [1]]);
});

test("passes the caller's vertex budget of one run on to the reconstruction", (): void => {
  const limited: IAutoMovieRecoveryInput = { ...rectangle, maxVerticesPerRun: 64 };
  assert.equal(requireRecoveryValue(observeRecoveryOpenContinuation(limited, saved(rectangle, true))).maxVerticesPerRun, 64);
  assert.equal(requireRecoveryValue(observeRecoveryOpenContinuation(rectangle, saved(rectangle, true))).maxVerticesPerRun, 2_000_000);
});

test("finds a saved curve that runs against its source, with the other material side", (): void => {
  const result = requireRecoveryValue(observeRecoveryOpenContinuation(rectangle, saved(rectangle, false)));
  assert.deepEqual(result.orientations, [[1], [1]]);
  assert.deepEqual(result.intervals, [{
    beforeSection: 0,
    afterSection: 1,
    pairs: [{ before: 0, after: 0, reverseAfter: false }],
    unresolved: [],
  }]);
});

test("retains the saved ordinals as unresolved when their ends lie elsewhere", (): void => {
  const bundle = saved(rectangle, true);
  const moved: IAutoMovieRecoveryMeshSections = {
    ...bundle,
    reports: bundle.reports.map((report: IAutoMovieRecoverySectionReport): IAutoMovieRecoverySectionReport => {
      const z: number = report.coordinateMm;
      const span: AutoMovieCubicBezierControls3 = [[3, 0, z], [2, 0, z], [1, 0, z], [0, 0, z]];
      return { ...report, open: report.open.map((fit) => ({ ...fit, curve: { ...fit.curve, spans: [span] } })) };
    }),
  };
  const result = requireRecoveryValue(observeRecoveryOpenContinuation(rectangle, moved));
  assert.deepEqual(result.orientations, [[null], [null]]);
  assert.deepEqual(result.intervals, [{
    beforeSection: 0,
    afterSection: 1,
    pairs: [],
    unresolved: [
      {
        before: [],
        after: [],
        reason: "Open, isolated or unrepresented source contour in this slab component",
      },
      {
        before: [0],
        after: [0],
        reason: "Saved open coefficients have no identical endpoint-bound source observation",
      },
    ],
  }]);
});

test("shares one side cut at nonvertex heights and keeps both sides at vertex heights", (): void => {
  function countedSource(): { source: IAutoMovieRecoveryInput; reads: () => number } {
    let reads = 0;
    return {
      source: {
        ...rectangle,
        triangles: rectangle.triangles.map((triangle) => new Proxy(triangle, {
          get(target, key, receiver): unknown {
            if (key === "map") ++reads;
            return Reflect.get(target, key, receiver);
          },
        })),
      },
      reads: (): number => reads,
    };
  }
  const nonvertex = countedSource();
  const nonvertexBundle = saved(rectangle, true, [0.5, 1.5]);
  const nonvertexResult = requireRecoveryValue(observeRecoveryOpenContinuation(nonvertex.source, nonvertexBundle));
  assert.equal(nonvertexResult.orientations.length, 2);
  const vertex = countedSource();
  const vertexBundle = saved(rectangle, true, [0.5, 2]);
  const vertexResult = observeRecoveryOpenContinuation(vertex.source, vertexBundle);
  assert.ok(vertexResult.success);
  assert.equal(requireRecoveryValue(vertexResult).orientations.length, 2);
  assert.ok(nonvertex.reads() < vertex.reads(), `${nonvertex.reads()} must stay below ${vertex.reads()}`);

  let controlReads = 0;
  const controlSource: IAutoMovieRecoveryInput = {
    ...rectangle,
    triangles: rectangle.triangles.map((triangle) => new Proxy(triangle, {
      get(target, key, receiver): unknown {
        if (key === "map") ++controlReads;
        return Reflect.get(target, key, receiver);
      },
    })),
  };
  for (const height of [0.5, 1.5]) {
    const faces = [0, 1];
    cutRecoveryMeshLevel(
      { vertices: controlSource.verticesMm, triangles: controlSource.triangles, canon: Int32Array.from(controlSource.verticesMm.keys()) },
      controlSource.verticesMm.map(([, , z]) => z),
      faces,
      height,
      "below",
    );
    cutRecoveryMeshLevel(
      { vertices: controlSource.verticesMm, triangles: controlSource.triangles, canon: Int32Array.from(controlSource.verticesMm.keys()) },
      controlSource.verticesMm.map(([, , z]) => z),
      faces,
      height,
      "above",
    );
  }
  assert.ok(controlReads > 0);
});

test("binds open continuation to matching source and selection identities before cutting", (): void => {
  const bundle = saved(rectangle, true);
  const matched = requireRecoveryValue(observeRecoveryOpenContinuation(rectangle, bundle));
  assert.equal(matched.sourceIdentity, "rectangle");
  assert.equal(matched.sourceSelectionIdentity, "rectangle-selection");
  let reads = 0;
  const counted: IAutoMovieRecoveryInput = {
    ...rectangle,
    triangles: rectangle.triangles.map((triangle) => new Proxy(triangle, {
      get(target, key, receiver): unknown {
        if (key === "map") ++reads;
        return Reflect.get(target, key, receiver);
      },
    })),
  };
  const cases: readonly [IAutoMovieRecoveryInput, IAutoMovieRecoveryMeshSections, string][] = [
    [{ ...counted, sourceIdentity: "other" }, bundle, "$input.bundle.policy.sourceIdentity"],
    [{ ...counted, sourceSelectionIdentity: "other" }, bundle, "$input.bundle.policy.sourceSelectionIdentity"],
    [{ ...counted, sourceIdentity: undefined }, bundle, "$input.sourceIdentity"],
    [{ ...counted, sourceSelectionIdentity: undefined }, bundle, "$input.sourceSelectionIdentity"],
    [counted, saved({ ...rectangle, sourceIdentity: undefined }, true), "$input.bundle.policy.sourceIdentity"],
  ];
  for (const [input, savedBundle, path] of cases) {
    const result = observeRecoveryOpenContinuation(input, savedBundle);
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.equal(result.errors[0]!.path, path);
  }
  assert.equal(reads, 0, "identity refusal must precede any cut");
});

test("refuses to reuse saved open sections after the registered policy or station addresses change", (): void => {
  const bundle = saved(rectangle, true);
  const policy = observeRecoveryOpenContinuation({ ...rectangle, sourceOrientationSign: -1 }, bundle);
  assert.equal(policy.success, false);
  assert.match(policy.errors[0]!.reason, /Saved fitting and station policy must remain unchanged/u);
  assert.equal(policy.value, null);
  const firstStation = observeRecoveryOpenContinuation(rectangle, {
    ...bundle,
    reports: [{ ...bundle.reports[0]!, coordinateMm: 1 / 4 }, bundle.reports[1]!],
  });
  assert.equal(firstStation.success, false);
  assert.match(firstStation.errors[0]!.reason, /Increasing aligned saved stations required/u);
  assert.equal(firstStation.value, null);
  const station = observeRecoveryOpenContinuation(rectangle, {
    ...bundle,
    reports: [bundle.reports[0]!, { ...bundle.reports[1]!, coordinateMm: 1 / 4 }],
  });
  assert.equal(station.success, false);
  assert.match(station.errors[0]!.reason, /Increasing aligned saved stations required/u);
  assert.deepEqual(station.value?.orientations, [[-1]]);
  assert.deepEqual(station.value?.intervals, []);
});
