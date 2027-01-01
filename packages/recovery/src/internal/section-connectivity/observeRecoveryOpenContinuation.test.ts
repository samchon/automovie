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

import { AutoMovieRecoveryOpenContinuation } from "../../reconstruction/AutoMovieRecoveryOpenContinuation";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { cutRecoveryMeshLevel } from "../level-sections/cutRecoveryMeshLevel";
import { traceRecoveryLevelBorders } from "../level-sections/traceRecoveryLevelBorders";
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

// Binary64 spacing on [1/2, 1) is 2^-53. Both addresses name the same cut.
const ABOVE_HALF = 0.5 + 2 ** -53;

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

test("refuses skipped level addresses before exposing an open continuation", () => {
  const progress: number[] = [];
  for (const afterMm of [2, 1 + 2 * Number.EPSILON, 1 + Number.EPSILON]) {
    const beforeMm = afterMm === 2 ? 0 : 1;
    const bundle = saved(rectangle, true, [beforeMm, beforeMm]);
    bundle.reports[1]!.coordinateMm = afterMm;
    bundle.loft.sections[1]!.coordinateMm = afterMm;
    bundle.levels = [{ beforeMm, coordinateMm: beforeMm, afterMm,
      pieces: [{ before: [0], after: [0], continues: true, borders: [] }] }];
    const result = AutoMovieRecoveryOpenContinuation.observe(rectangle, bundle,
      completed => { progress.push(completed); });
    if (afterMm === 1 + Number.EPSILON) {
      const graph = requireRecoveryValue(result);
      assert.deepEqual(graph.stations, [
        { coordinateMm: 1, heightMm: 1, side: "below" },
        { coordinateMm: afterMm, heightMm: 1, side: "above" },
      ]);
      assert.deepEqual(graph.intervals[0]!.pairs, [{ before: 0, after: 0, reverseAfter: false }]);
      assert.deepEqual(progress, [1, 2]);
    } else {
      assert.ok(!result.success && result.value === null);
      assert.deepEqual(result.errors.map(({ path }) => path), ["$input.bundle.levels[0]"]);
      assert.deepEqual(progress, []);
    }
  }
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
  assert.deepEqual(forward.frame, { axis: [0, 0, 1], reference: [1, 0, 0], sourceOrientationSign: 1 });
  assert.notEqual(forward.frame!.axis, rectangle.axis);
  assert.notEqual(forward.frame!.reference, rectangle.reference);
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
  function countedSource(): { source: IAutoMovieRecoveryInput; maps: () => number; ties: () => number } {
    let maps = 0, ties = 0;
    return {
      source: {
        ...rectangle,
        triangles: rectangle.triangles.map((triangle) => new Proxy(triangle, {
          get(target, key, receiver): unknown {
            if (key === "map") ++maps;
            if (key === Symbol.iterator) ++ties;
            return Reflect.get(target, key, receiver);
          },
        })),
      },
      maps: (): number => maps,
      ties: (): number => ties,
    };
  }
  const faces = [0, 1];
  const heights = rectangle.verticesMm.map(([, , z]) => z);
  for (const stations of [[0.5, 1.5], [0.25, 0.5, 1.5, 1.75]]) {
    const nonvertex = countedSource();
    const bundle = saved(rectangle, true, stations);
    const result = requireRecoveryValue(observeRecoveryOpenContinuation(nonvertex.source, bundle));
    assert.equal(result.orientations.length, stations.length);
    const tieBound: number = (stations.length + rectangle.verticesMm.length) * faces.length;
    assert.ok(nonvertex.ties() > 0 && nonvertex.ties() <= tieBound, `${nonvertex.ties()} tie scans exceed ${tieBound}`);
    let controlMaps = 0;
    const controlSkin = {
      vertices: rectangle.verticesMm,
      triangles: rectangle.triangles.map((triangle) => new Proxy(triangle, {
        get(target, key, receiver): unknown {
          if (key === "map") ++controlMaps;
          return Reflect.get(target, key, receiver);
        },
      })),
      canon: Int32Array.from(rectangle.verticesMm.keys()),
    };
    for (const height of stations) {
      cutRecoveryMeshLevel(controlSkin, heights, faces, height, "below");
      cutRecoveryMeshLevel(controlSkin, heights, faces, height, "above");
      traceRecoveryLevelBorders(controlSkin, heights, faces, height);
    }
    // Preparation, critical classification and each adjacent slab query read
    // one map per face and interval; a shared station then needs one cut and one
    // border trace. A two-sided station needs one extra cut.
    const baseline: number = 2 * faces.length * stations.length;
    const bound: number = baseline + 2 * faces.length * stations.length;
    assert.ok(baseline + controlMaps > bound, "the two-sided control must exceed the derived saving bound");
    assert.ok(nonvertex.maps() <= bound, `${nonvertex.maps()} <= ${bound}`);
    assert.ok(nonvertex.maps() <= baseline + controlMaps, `${nonvertex.maps()} <= ${baseline + controlMaps}`);
  }
  const regular = countedSource();
  const regularBundle = saved(rectangle, true, [0.5, 1.5]);
  const regularResult = observeRecoveryOpenContinuation(regular.source, regularBundle);
  assert.deepEqual(regularResult, observeRecoveryOpenContinuation(rectangle, regularBundle));
  assert.ok(regular.maps() > 0);
  const vertex = countedSource();
  const vertexResult = observeRecoveryOpenContinuation(vertex.source, saved(rectangle, true, [0.5, 2]));
  assert.ok(vertexResult.success);
  assert.equal(requireRecoveryValue(vertexResult).orientations.length, 2);
  // The vertex height scans its active faces once per side, while the nonvertex height scans once.
  assert.ok(regular.maps() < vertex.maps(), "a vertex needs a separate cut on either side");
  const vertexTieBound: number = (2 + rectangle.verticesMm.length) * faces.length;
  assert.ok(vertex.ties() > 0 && vertex.ties() <= vertexTieBound, `${vertex.ties()} tie scans exceed ${vertexTieBound}`);
  // Direct mapped side reads perform one tie scan per station without a second side.
  const directBundle = saved(rectangle, true, [0.5, ABOVE_HALF]);
  directBundle.levels = [{ coordinateMm: 0.5, beforeMm: 0.5, afterMm: ABOVE_HALF }];
  const direct = countedSource();
  const directResult = observeRecoveryOpenContinuation(direct.source, directBundle);
  assert.ok(directResult.success);
  assert.ok(direct.ties() > 0 && direct.ties() <= 4 * faces.length);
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

test("records ordered station sides and refuses ambiguous level addresses", (): void => {
  const bundle = saved(rectangle, true);
  const matched = requireRecoveryValue(observeRecoveryOpenContinuation(rectangle, bundle));
  assert.deepEqual(matched.stations, [
    { coordinateMm: 0.5, heightMm: 0.5, side: null },
    { coordinateMm: 1.5, heightMm: 1.5, side: null },
  ]);
  const separated = observeRecoveryOpenContinuation(rectangle, {
    ...bundle,
    levels: [{ coordinateMm: 0.5, beforeMm: 0.5, afterMm: 1.5 }],
  });
  assert.equal(separated.success, false);
  assert.equal(separated.value, null);
  assert.equal(separated.errors[0]!.path, "$input.bundle.levels[0]");
  assert.match(separated.errors[0]!.reason, /does not match its saved sections or curves/u);
  const mapped: IAutoMovieRecoveryMeshSections = {
    ...saved(rectangle, true, [0.5, ABOVE_HALF]),
    levels: [{ coordinateMm: 0.5, beforeMm: 0.5, afterMm: ABOVE_HALF }],
  };
  const graph = requireRecoveryValue(observeRecoveryOpenContinuation(rectangle, mapped));
  assert.deepEqual(graph.stations, [
    { coordinateMm: 0.5, heightMm: 0.5, side: "below" },
    { coordinateMm: ABOVE_HALF, heightMm: 0.5, side: "above" },
  ]);
  const ambiguous: IAutoMovieRecoveryMeshSections = {
    ...bundle,
    levels: [
      { coordinateMm: 0.5, beforeMm: 0.5, afterMm: 1.5 },
      { coordinateMm: 1.5, beforeMm: 1.5, afterMm: 2.5 },
    ],
  };
  const refused = observeRecoveryOpenContinuation(rectangle, ambiguous);
  assert.equal(refused.success, false);
  assert.equal(refused.value, null);
  assert.equal(refused.errors[0]!.path, "$input.bundle.levels[1]");
  assert.match(refused.errors[0]!.reason, /level addresses overlap or repeat/u);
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
