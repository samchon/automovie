import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryChartLeafFit } from "../contracts";

import { relateRecoveryChartControls } from "../chart-constraints/relateRecoveryChartControls";
import { assembleRecoveryChartLeaf } from "../chart-fitting/assembleRecoveryChartLeaf";
import { createRecoveryChartLeafControls } from "../chart-fitting/createRecoveryChartLeafControls";
import { fitRecoveryBezierPolyline } from "../polyline-fitting/fitRecoveryBezierPolyline";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { createRecoveryChartBoundary } from "./createRecoveryChartBoundary";
import { prepareRecoveryChartLeafBoundary } from "./prepareRecoveryChartLeafBoundary";

describe("prepareRecoveryChartLeafBoundary", (): void => {
  const corners: AutoMovieVector3Tuple[] = [[0, 0, 0], [100, 0, 0], [100, 100, 0], [0, 100, 0]];
  // Sides 0..3 are v = 0, u = 1, v = 1 and u = 0, each oriented by increasing phase.
  const sides: [AutoMovieVector3Tuple, AutoMovieVector3Tuple][] = [
    [corners[0], corners[1]],
    [corners[1], corners[2]],
    [corners[3], corners[2]],
    [corners[0], corners[3]],
  ];
  const registry = requireRecoveryValue(createRecoveryChartLeafControls({ leaves: [{ id: "root", bounds: [0, 1, 0, 1] }], maxControls: 64 }));

  test("fixes the twelve collar coefficients on the boundary lines and leaves the interior free", (): void => {
    const controls = requireRecoveryValue(prepareRecoveryChartLeafBoundary(input(sides), registry));
    assert.equal(controls.length, 16);
    const fixed = controls.filter((p): p is Readonly<AutoMovieVector3Tuple> => p !== null);
    assert.equal(fixed.length, 12);
    for (const p of fixed) {
      assert.equal(p[2], 0);
      assert.ok([p[0], p[1]].some((x: number): boolean => Math.abs(x) <= 1e-9 || Math.abs(x - 100) <= 1e-9), p.join(","));
    }
    // The four chart corners are the authoritative curve endpoints, bit for bit.
    for (const corner of corners)
      assert.ok(fixed.some((p): boolean => p.every((x: number, k: number): boolean => x === corner[k])), corner.join(","));
  });

  test("refuses boundary curves that disagree at a shared corner", (): void => {
    const shifted: [AutoMovieVector3Tuple, AutoMovieVector3Tuple][] = [sides[0], [[100, 1, 0], corners[2]], sides[2], sides[3]];
    const result = prepareRecoveryChartLeafBoundary(input(shifted), registry);
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.match(result.errors[0]!.reason, /disagree at a shared corner/u);
  });

  test("Reuse chart edge stations and preserve disagreement checks at shared corners", (): void => {
    const spanReadCounts: number[] = [];
    const knotReadCounts: number[] = [];
    const assembleKnotReads: number[] = [];

    for (const divisions of [8, 16]) {
      // Subdivide the square into `divisions` strips along u (each side 0 and 2 has `divisions` outer edges in 1 span).
      const leaves = Array.from({ length: divisions }, (_, i) => ({
        id: `leaf-${i}`,
        bounds: [i / divisions, (i + 1) / divisions, 0, 1] as [number, number, number, number],
      }));
      const reg = requireRecoveryValue(
        createRecoveryChartLeafControls({ leaves, maxControls: divisions * 16 + 16 }),
      );
      const baseInput = input(sides);
      let knotReads: number = 0;
      const watchedKnots = baseInput.knots.map(
        (list) =>
          new Proxy(list, {
            get(target, prop, receiver) {
              if (typeof prop === "string" && /^\d+$/u.test(prop)) ++knotReads;
              return Reflect.get(target, prop, receiver);
            },
          }),
      ) as unknown as typeof baseInput.knots;
      let spanReads: number = 0;
      const watchedCurves = baseInput.curves.map((curveFit) => ({
        ...curveFit,
        curve: {
          ...curveFit.curve,
          spans: new Proxy(curveFit.curve.spans, {
            get(target, prop, receiver) {
              if (typeof prop === "string" && /^\d+$/u.test(prop)) ++spanReads;
              return Reflect.get(target, prop, receiver);
            },
          }),
        },
      })) as unknown as typeof baseInput.curves;

      const controls: (Readonly<AutoMovieVector3Tuple> | null)[] = requireRecoveryValue(
        prepareRecoveryChartLeafBoundary(
          { ...baseInput, curves: watchedCurves, knots: watchedKnots },
          reg,
        ),
      );
      spanReadCounts.push(spanReads);
      knotReadCounts.push(knotReads);
      assert.equal(controls.length, reg.controls);

      // Verify exact corner disagreement still refuses when side 1 corner diverges from side 0 corner.
      const disagree: [AutoMovieVector3Tuple, AutoMovieVector3Tuple][] = [
        sides[0]!,
        [[100, 0.5, 0], corners[2]!],
        sides[2]!,
        sides[3]!,
      ];
      const refused = prepareRecoveryChartLeafBoundary(input(disagree), reg);
      assert.equal(refused.success, false);
      assert.match(refused.errors[0]!.reason, /disagree at a shared corner/u);

      // MC4: assembleRecoveryChartLeaf with N outer edges on N + 1 knots (normal + reversed boundary + end between knots).
      const knots: number[] = Array.from({ length: divisions + 1 }, (_, i) => i / divisions);
      const spans = Array.from({ length: divisions }, (_, i) => {
        const x0: number = (100 * i) / divisions;
        const x1: number = (100 * (i + 1)) / divisions;
        return [
          [x0, 0, 0] as AutoMovieVector3Tuple,
          [x0 + (x1 - x0) / 3, 0, 0] as AutoMovieVector3Tuple,
          [x0 + (2 * (x1 - x0)) / 3, 0, 0] as AutoMovieVector3Tuple,
          [x1, 0, 0] as AutoMovieVector3Tuple,
        ] as const;
      });
      const owner = createRecoveryChartBoundary({ toleranceMm: 1e-4, maxSpans: 4, cornerDegrees: 45 });
      const baseBounds = sides.map(([a, b], idx) =>
        requireRecoveryValue(owner.get([`s${idx}a`, `s${idx}b`], [a, b])),
      );
      let aKnotReads: number = 0;
      const watchedBoundaryKnots = new Proxy(knots, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++aKnotReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const side0Multi = {
        ...baseBounds[0]!,
        knots: watchedBoundaryKnots,
        canonicalKnots: knots,
        canonicalCurve: {
          ...baseBounds[0]!.canonicalCurve,
          spans: spans.map((s) => [[...s[0]], [...s[1]], [...s[2]], [...s[3]]] as [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple]),
          phaseIntervals: Array.from({ length: divisions }, () => 100 / divisions),
        },
      };
      const controlsMm: AutoMovieVector3Tuple[] = controls.map(
        (p) => (p ? [p[0], p[1], p[2]] : [50, 50, 0]),
      );
      const layoutLeaves = leaves.map((leaf) => ({
        ...leaf,
        root: leaf.id,
        level: 0,
      }));
      const assembled = requireRecoveryValue(
        assembleRecoveryChartLeaf([
          {
            name: "grid",
            controlsMm,
            patches: reg.patches.map((patch) => ({ id: patch.id, controlIds: [...patch.controlIds] })),
            boundaries: [side0Multi, baseBounds[1]!, baseBounds[2]!, baseBounds[3]!],
            leafLayout: { leaves: layoutLeaves, edges: reg.edges, bindings: reg.bindings },
          },
        ]),
      );
      assembleKnotReads.push(aKnotReads);
      assert.equal(assembled.unmatchedBoundarySpans, 0);
      assert.ok(assembled.maximumCanonicalRestrictionDifferenceMm <= 1e-9);

      // Reversed boundary still binds accurately without crossing knots.
      const reversedBound = {
        ...side0Multi,
        reversed: true,
        canonicalCurve: {
          ...side0Multi.canonicalCurve,
          spans: [...side0Multi.canonicalCurve.spans]
            .reverse()
            .map((s) => [s[3], s[2], s[1], s[0]] as [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple]),
        },
      };
      const reversedResult = requireRecoveryValue(
        assembleRecoveryChartLeaf([
          {
            name: "grid-rev",
            controlsMm,
            patches: reg.patches.map((patch) => ({ id: patch.id, controlIds: [...patch.controlIds] })),
            boundaries: [reversedBound, baseBounds[1]!, baseBounds[2]!, baseBounds[3]!],
            leafLayout: { leaves: layoutLeaves, edges: reg.edges, bindings: reg.bindings },
          },
        ]),
      );
      assert.ok(reversedResult.maximumCanonicalRestrictionDifferenceMm <= 1e-9);
    }

    // MC5: each of the 4 sides prepares its single span control net once (4 total) instead of re-reading per edge (18 / 34).
    assert.deepEqual(spanReadCounts, [4, 4]);
    // MC4: knot lookup grows O(N log N) or O(N), never quadratic O(N^2) (80/288).
    assert.ok(assembleKnotReads[1]! <= assembleKnotReads[0]! * 2.5, `assemble knot reads: ${assembleKnotReads}`);
    assert.ok(knotReadCounts[1]! <= knotReadCounts[0]! * 2.5, `boundary knot reads: ${knotReadCounts}`);

    // MC8: relateRecoveryChartControls preserves product and sum overflow refusals without per-product array allocation.
    const productOverflow = relateRecoveryChartControls({
      controls: 3,
      fixed: [{ id: 0, pointMm: [1, 0, 0] }],
      relations: [
        { id: 1, terms: [{ id: 0, weight: 1e200 }] },
        { id: 2, terms: [{ id: 1, weight: 1e200 }] },
      ],
    });
    assert.equal(productOverflow.success, false);
    assert.match(productOverflow.errors[0]!.reason, /overflowed/u);

    const sumOverflow = relateRecoveryChartControls({
      controls: 2,
      fixed: [{ id: 0, pointMm: [1e308, 0, 0] }],
      relations: [{ id: 1, terms: [{ id: 0, weight: 2 }] }],
    });
    assert.equal(sumOverflow.success, false);
    assert.match(sumOverflow.errors[0]!.reason, /overflowed/u);
  });

  function input(curves: [AutoMovieVector3Tuple, AutoMovieVector3Tuple][]): IAutoMovieRecoveryChartLeafFit.IInput {
    return {
      name: "square",
      verticesMm: [...corners, [50, 50, 0]],
      triangles: [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]],
      parameters: [[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.5]],
      curves: curves.map((pointsMm, k: number) =>
        requireRecoveryValue(fitRecoveryBezierPolyline({
          name: `square.boundary.${k}`,
          pointsMm,
          closed: false,
          corners: [],
          toleranceMm: 1e-4,
          maxSpans: 4,
          parameterization: "chord",
        }))),
      knots: [[0, 1], [0, 1], [0, 1], [0, 1]],
      toleranceMm: 1e-4,
      maxPatches: 9,
      maxIterations: 1000,
      maxObservationRows: 250_000,
      maxRefinements: 0,
    };
  }
});
