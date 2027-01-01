import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryOpenContinuation } from "../contracts";

import { recoveryPrismOracle } from "../test/recovery/recoveryPrismOracle";
import { reconstructRecoveryOpenRun } from "../artifact-reconstruction/reconstructRecoveryOpenRun";
import { prepareRecoveryLocalContinuation } from "./prepareRecoveryLocalContinuation";
import { prepareRecoveryOpenRuns } from "./prepareRecoveryOpenRuns";

describe("prepareRecoveryLocalContinuation", (): void => {
  /** The prism's two saved stations, each with one open straight arc, paired once. */
  function twoSavedStations(): { bundle: recoveryPrismOracle.Input; graph: IAutoMovieRecoveryOpenContinuation } {
    const bundle: recoveryPrismOracle.Input = recoveryPrismOracle.makeInput(false);
    for (const report of bundle.reports) {
      const y: number = report.coordinateMm;
      report.open.push({
        curve: {
          type: "cubicBezier", name: `line.${y}`, closed: false, unit: "mm", phaseUnit: "mm",
          phaseIntervals: [3],
          spans: [[[6, y, 0], [7, y, 0], [8, y, 0], [9, y, 0]]],
        },
        sampleMaximumMm: 0, polylineUpperEstimateMm: 0, toleranceMet: true, observationsPerSpan: 2, handleFallbacks: 0,
      });
    }
    return {
      bundle,
      graph: {
        sourceIdentity: "prism",
        sourceSelectionIdentity: "prism-selection",
        stations: [
          { coordinateMm: 0, heightMm: 0, side: null },
          { coordinateMm: 2, heightMm: 2, side: null },
        ],
        intervals: [{ beforeSection: 0, afterSection: 1, pairs: [{ before: 0, after: 0, reverseAfter: false }], unresolved: [] }],
        orientations: [[1], [1]],
        diagnostics: [],
        resolutionMm: 0.5,
        maxVerticesPerRun: 1024,
      },
    };
  }

  test("maps the single directed pair both ways and retains its reversal", (): void => {
    const { bundle, graph } = twoSavedStations();
    for (const reverse of [false, true]) {
      graph.intervals[0]!.pairs[0]!.reverseAfter = reverse;
      const edge = { before: { section: 0, arc: 0 }, after: { section: 1, arc: 0 }, pairOrdinal: 0, reverse };
      const local = prepareRecoveryLocalContinuation(bundle, graph);
      assert.deepEqual(local.outgoing.get("0:0"), edge);
      assert.deepEqual(local.incoming.get("1:0"), edge);
      assert.equal(local.pairs, 1);
      assert.equal(local.unsupportedGroups, 0);
      assert.equal(local.key({ section: 3, arc: 4 }), "3:4");
    }
  });

  test("counts unresolved groups and the ones that hold open arcs", (): void => {
    const { bundle, graph } = twoSavedStations();
    graph.intervals[0] = {
      ...graph.intervals[0]!,
      pairs: [],
      unresolved: [
        { before: [0], after: [0], reason: "ambiguous" },
        { before: [], after: [], reason: "empty" },
      ],
    };
    const local = prepareRecoveryLocalContinuation(bundle, graph);
    assert.equal(local.pairs, 0);
    assert.equal(local.unsupportedGroups, 2);
    assert.equal(local.unsupportedGroupsWithOpenArcs, 1);
    assert.equal(local.outgoing.size, 0);
  });

  test("refuses graph source or selection identities that differ from the saved bundle", (): void => {
    const { bundle, graph } = twoSavedStations();
    const mismatches: readonly [typeof bundle, typeof graph][] = [
      [bundle, { ...graph, sourceIdentity: "other" }],
      [bundle, { ...graph, sourceSelectionIdentity: "other" }],
      [{ ...bundle, policy: { ...bundle.policy, sourceIdentity: undefined } }, graph],
      [{ ...bundle, policy: { ...bundle.policy, sourceSelectionIdentity: undefined } }, graph],
    ];
    for (const [b, g] of mismatches)
      assert.throws(
        () => prepareRecoveryLocalContinuation(b, g),
        /Open continuation source identities must match the saved mesh sections/u,
      );
  });

  test("binds ordered physical stations and cut sides through every graph reader", (): void => {
    const { bundle, graph } = twoSavedStations();
    const shiftedBundle = {
      ...bundle,
      loft: {
        ...bundle.loft,
        sections: bundle.loft.sections.map((section) => ({ ...section, coordinateMm: section.coordinateMm + 0.5 })),
      },
      reports: bundle.reports.map((report) => ({ ...report, coordinateMm: report.coordinateMm + 0.5 })),
    };
    const shiftedGraph = {
      ...graph,
      stations: [
        { coordinateMm: 0.5, heightMm: 0.5, side: null },
        { coordinateMm: 2.5, heightMm: 2.5, side: null },
      ],
    };
    assert.ok(prepareRecoveryLocalContinuation(bundle, graph).pairs === 1);
    assert.ok(prepareRecoveryOpenRuns(bundle, graph).pairs === 1);
    assert.equal(reconstructRecoveryOpenRun(bundle, graph).openReports.pairs, 1);
    for (const [target, foreign] of [
      [bundle, shiftedGraph],
      [shiftedBundle, graph],
    ] as const) {
      assert.throws(() => prepareRecoveryLocalContinuation(target, foreign), /station addresses/u);
      assert.throws(() => prepareRecoveryOpenRuns(target, foreign), /station addresses/u);
      assert.throws(() => reconstructRecoveryOpenRun(target, foreign), /station addresses/u);
    }
    const wrongSide = { ...graph, stations: [{ coordinateMm: 0, heightMm: 0, side: "below" as const }, graph.stations[1]!] };
    assert.throws(() => prepareRecoveryLocalContinuation(bundle, wrongSide), /station addresses/u);
    const wrongHeight = { ...graph, stations: [{ ...graph.stations[0]!, heightMm: 1 }, graph.stations[1]!] };
    assert.throws(() => prepareRecoveryLocalContinuation(bundle, wrongHeight), /station addresses/u);
  });

  test("refuses incomplete sidecars, unaddressed arcs and overlapping records", (): void => {
    const { bundle, graph } = twoSavedStations();
    const pair = graph.intervals[0]!.pairs[0]!;
    const refusals: readonly [IAutoMovieRecoveryOpenContinuation, RegExp][] = [
      [{ ...graph, intervals: [] }, /complete source-free open-continuation sidecar/u],
      [{ ...graph, orientations: [[1]] }, /complete source-free open-continuation sidecar/u],
      [{ ...graph, resolutionMm: 0 }, /complete source-free open-continuation sidecar/u],
      [{ ...graph, maxVerticesPerRun: 3 }, /complete source-free open-continuation sidecar/u],
      [{ ...graph, intervals: [{ ...graph.intervals[0]!, afterSection: 2 }] }, /address every adjacent saved section exactly/u],
      [{ ...graph, intervals: [{ ...graph.intervals[0]!, pairs: [{ ...pair, after: 1 }] }] }, /does not match saved coefficient authority/u],
      [{ ...graph, intervals: [{ ...graph.intervals[0]!, pairs: [pair, pair] }] }, /Open adjacency records overlap/u],
      [{ ...graph, intervals: [{ ...graph.intervals[0]!, pairs: [] }] }, /omits a saved arc/u],
      [{ ...graph, orientations: [[1], []] }, /Orientation witnesses must align with saved arcs/u],
    ];
    for (const [invalid, diagnostic] of refusals)
      assert.throws(() => prepareRecoveryLocalContinuation(bundle, invalid), diagnostic);
  });
});
