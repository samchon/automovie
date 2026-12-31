import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryAnalyticDomain,
  IAutoMovieRecoveryAnalyticRealizationInput,
} from "../contracts";

import { recoveryPrismOracle } from "../test/recovery/recoveryPrismOracle";
import { realizeRecoveryAnalyticDomains } from "./realizeRecoveryAnalyticDomains";

describe("realizeRecoveryAnalyticDomains", (): void => {
  /** Two saved square rings at y = 0 and y = 2 mm, one closed group between them. */
  const saved: recoveryPrismOracle.Input = recoveryPrismOracle.makeInput(false);
  const [lowerSection, upperSection] = saved.loft.sections;
  const lower: IAutoMovieCubicBezierCurve64 = lowerSection.loops[0].curve;
  const upper: IAutoMovieCubicBezierCurve64 = upperSection.loops[0].curve;
  const metres = (p: readonly number[]): IAutoMovieVector3 => ({ x: p[0] * 0.001, y: p[1] * 0.001, z: p[2] * 0.001 });
  /** One ruled patch per span: its first row is the lower span, its last the upper span. */
  function tube(id: string): IAutoMovieRecoveryAnalyticDomain {
    const controls: IAutoMovieVector3[] = [];
    const patches: IAutoMovieBicubicAtlasGeometry.IPatch[] = [];
    const boundaryAuthorities: NonNullable<IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]> = [];
    lower.spans.forEach((span, k: number): void => {
      const base: number = controls.length;
      for (let row: number = 0; row < 4; row++)
        for (let column: number = 0; column < 4; column++)
          controls.push(
            row === 0
              ? metres(span[column])
              : row === 3
                ? metres(upper.spans[k][column])
                : { x: span[column][0] * 0.001, y: ((2 * row) / 3) * 0.001, z: span[column][2] * 0.001 },
          );
      patches.push({ id: `${id}.${k}`, controlIds: Array.from({ length: 16 }, (_: unknown, i: number): number => base + i) });
      boundaryAuthorities.push({ id: `lower.${k}`, controlIds: [base, base + 1, base + 2, base + 3] });
      boundaryAuthorities.push({ id: `upper.${k}`, controlIds: [base + 12, base + 13, base + 14, base + 15] });
    });
    return {
      id,
      geometry: { type: "bicubic-atlas", topologyDomain: id, controls, patches, boundaryAuthorities, tolerance: 1e-5, maxCells: 32, maxVertices: 512 },
      closedGroups: [{ interval: 0, group: 0 }],
      openPairs: [],
      openUnresolved: [],
      ports: [
        { curveName: lower.name, side: "lower" },
        { curveName: upper.name, side: "upper" },
      ],
      curveBindings: lower.spans.flatMap((_, k: number) => [
        { curveName: lower.name, span: k, authority: `lower.${k}` },
        { curveName: upper.name, span: k, authority: `upper.${k}` },
      ]),
      observationComplete: true,
      unrepresentedDomains: [],
    };
  }
  function realize(...analyticDomains: IAutoMovieRecoveryAnalyticDomain[]): ReturnType<typeof realizeRecoveryAnalyticDomains> {
    const bundle: IAutoMovieRecoveryAnalyticRealizationInput = { ...saved, analyticDomains };
    return realizeRecoveryAnalyticDomains(bundle);
  }
  function diagnostics(domain: IAutoMovieRecoveryAnalyticDomain): string[] {
    const [report] = realize(domain).reports;
    assert.ok(report !== undefined);
    assert.equal(report.admitted, false);
    return report.diagnostics;
  }

  test("returns an empty realization without analytic domains", (): void => {
    const result = realize();
    assert.deepEqual([result.parts, result.construction, result.reports], [[], [], []]);
    assert.deepEqual([result.closedGroups.size, result.openPairs.size, result.openUnresolved.size], [0, 0, 0]);
  });

  test("admits a domain whose native sides are its saved spans and records its ownership", (): void => {
    const result = realize(tube("tube"));
    const [report] = result.reports;
    assert.ok(report !== undefined);
    assert.deepEqual([report.id, report.admitted, report.observationComplete], ["tube", true, true]);
    assert.deepEqual(report.refusals, []);
    assert.deepEqual(result.parts.map((part) => [part.id, part.geometry.type]), [["tube", "mesh"]]);
    assert.deepEqual([...result.closedGroups], [["0:0", "tube"]]);
    // One construction polygon per native authority, in metres, in authority order.
    assert.deepEqual(
      result.construction.map((row) => row.id),
      [0, 1, 2, 3].flatMap((k: number): string[] => [`tube.native.lower.${k}`, `tube.native.upper.${k}`]),
    );
    const [first] = result.construction;
    assert.ok(first !== undefined);
    assert.deepEqual(first.points, lower.spans[0].map((p) => [p[0] * 0.001, p[1] * 0.001, p[2] * 0.001]));
  });

  test("refuses coefficients that differ from their saved curve by more than rounding", (): void => {
    const domain: IAutoMovieRecoveryAnalyticDomain = tube("tube");
    const controls: IAutoMovieVector3[] = domain.geometry.controls.map(
      (point: IAutoMovieVector3, i: number): IAutoMovieVector3 => (i === 1 ? { ...point, x: point.x + 1e-9 } : point),
    );
    assert.deepEqual(diagnostics({ ...domain, geometry: { ...domain.geometry, controls } }), [
      "Native analytic coefficients differ from their saved curve's forward unit authority",
    ]);
  });

  test("refuses missing span bindings, ports, saved curves and unique authorities", (): void => {
    const domain: IAutoMovieRecoveryAnalyticDomain = tube("tube");
    assert.deepEqual(diagnostics({ ...domain, curveBindings: domain.curveBindings.slice(1) }), [
      "Every saved port span requires its native coefficient binding",
    ]);
    assert.deepEqual(diagnostics({ ...domain, ports: domain.ports.slice(0, 1) }), [
      "A delegated occurrence lacks a complete named port inventory",
    ]);
    assert.deepEqual(diagnostics({ ...domain, ports: [...domain.ports, { curveName: "unknown", side: "upper" }] }), [
      "A port must name a saved lower or upper curve",
    ]);
    assert.deepEqual(diagnostics({ ...domain, curveBindings: [...domain.curveBindings, { curveName: lower.name, span: 0, authority: "lower.0" }] }), [
      "A binding requires one saved millimetre curve span and named port",
    ]);
    const [owner] = domain.geometry.boundaryAuthorities ?? [];
    assert.ok(owner !== undefined);
    assert.deepEqual(
      diagnostics({ ...domain, geometry: { ...domain.geometry, boundaryAuthorities: [...(domain.geometry.boundaryAuthorities ?? []), owner] } }),
      ["Native authority identity is not unique"],
    );
    assert.deepEqual(diagnostics({ ...domain, closedGroups: [{ interval: 0, group: 1 }] }), ["Closed analytic ownership addresses no saved group"]);
    assert.deepEqual(diagnostics({ ...domain, openPairs: [{ interval: 0, pair: 0 }] }), ["Open analytic ownership requires its saved continuation pair"]);
    assert.deepEqual(diagnostics({ ...domain, geometry: { ...domain.geometry, topologyDomain: "other" } }), [
      "A named analytic domain requires complete ownership and qualification records",
    ]);
  });

  test("refuses shared ownership, repeated identities and tensor-family occurrences", (): void => {
    const shared = realize(tube("a"), tube("b"));
    assert.deepEqual(
      shared.reports.map((report) => [report.id, report.admitted, report.diagnostics]),
      [
        ["a", false, ["Multiple analytic owners claim c:0:0"]],
        ["b", false, ["Multiple analytic owners claim c:0:0"]],
      ],
    );
    assert.deepEqual(shared.reports.map((report) => report.refusals.map((refusal) => refusal.code)), [["conflict"], ["conflict"]]);
    const repeated = realize(tube("a"), { ...tube("a"), closedGroups: [] });
    assert.deepEqual(repeated.reports.map((report) => report.diagnostics), [
      ["Analytic identity is not unique: a"],
      ["Analytic identity is not unique: a"],
    ]);
    const occupied = realizeRecoveryAnalyticDomains({
      ...saved,
      analyticDomains: [tube("tube")],
      tensorFamilies: [{ replacedGroups: [{ interval: 0, group: 0 }] }],
    });
    assert.deepEqual(occupied.reports.map((report) => report.diagnostics), [["Occurrence already belongs to a tensor family: c:0:0"]]);
    assert.deepEqual([occupied.parts, [...occupied.closedGroups]], [[], []]);
  });
});
