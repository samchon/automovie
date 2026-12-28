import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type { IAutoMovieRecoveryCurveBundle } from "../contracts";

import { AutoMovieRecoveryCurveConversion } from "../../index";
import { rebindRecoveryCurveAuthorities } from "./rebindRecoveryCurveAuthorities";

describe("rebindRecoveryCurveAuthorities", (): void => {
  function curve(name: string, span: AutoMovieCubicBezierControls3): IAutoMovieCubicBezierCurve64 {
    return {
      type: "cubicBezier",
      name,
      closed: false,
      unit: "mm",
      phaseUnit: "mm",
      phaseIntervals: [3],
      spans: [span],
    };
  }

  const edge: AutoMovieCubicBezierControls3 = [
    [0, 0, 0],
    [1000, 0, 0],
    [2000, 0, 0],
    [3000, 0, 0],
  ];
  const moved: AutoMovieCubicBezierControls3 = [
    [0, 0, 0],
    [1000, 1000, 0],
    [2000, 1000, 0],
    [3000, 0, 0],
  ];

  /** A geometry whose first four controls are the span's controls in metres, and one free control. */
  function geometry(span: AutoMovieCubicBezierControls3): IAutoMovieBicubicAtlasGeometry {
    return {
      type: "bicubic-atlas",
      topologyDomain: "surface",
      controls: [
        ...span.map(([x, y, z]) => ({ x: x * 0.001, y: y * 0.001, z: z * 0.001 })),
        { x: 9, y: 9, z: 9 },
      ],
      patches: [],
      tolerance: 1e-6,
      maxCells: 64,
      maxVertices: 1024,
    };
  }

  function record(
    span: AutoMovieCubicBezierControls3,
    curveName: string = "edge",
  ): IAutoMovieRecoveryCurveBundle {
    return {
      loft: { sections: [{ loops: [{ curve: curve("edge", span) }] }] },
      reports: [],
      tensorFamilies: [
        {
          id: "family",
          geometry: geometry(edge),
          replacedGroups: [],
          boundaries: [{ curveName, controlIds: [[0, 1, 2, 3]], phaseIntervals: [3] }],
        },
      ],
    };
  }

  test("leaves a publication without bound surfaces or curves untouched", (): void => {
    const source = Object.freeze({});
    const result = Object.freeze({});
    assert.equal(rebindRecoveryCurveAuthorities(source, result), undefined);
    assert.deepEqual(source, {});
    assert.deepEqual(result, {});
  });

  test("moves the converted surface's bound controls to the converted curve in metres", (): void => {
    const original: IAutoMovieRecoveryCurveBundle = record(edge);
    const converted: IAutoMovieRecoveryCurveBundle = record(moved);
    rebindRecoveryCurveAuthorities(original, converted);
    const [convertedFamily] = converted.tensorFamilies ?? [];
    const [originalFamily] = original.tensorFamilies ?? [];
    assert.ok(convertedFamily !== undefined && originalFamily !== undefined);
    assert.deepEqual(convertedFamily.geometry.controls, [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 1, z: 0 },
      { x: 2, y: 1, z: 0 },
      { x: 3, y: 0, z: 0 },
      { x: 9, y: 9, z: 9 },
    ]);
    assert.deepEqual(originalFamily.geometry.controls, geometry(edge).controls);
  });

  test("rebinds shifted axes and rejects a broken chart before writing any control", (): void => {
    const vertical: AutoMovieCubicBezierControls3 = [
      [5, 4, 3], [5, 4, 2], [5, 4, 1], [5, 4, 0],
    ];
    for (const span of [vertical, moved]) {
      const converted = record(span);
      AutoMovieRecoveryCurveConversion.rebindRecoveryCurveAuthorities(record(edge), converted);
      assert.deepEqual(converted.tensorFamilies![0]!.geometry, geometry(span));
    }
    for (const originalBroken of [true, false]) {
      const original = record(edge);
      const converted = record(moved);
      const broken = originalBroken ? original : converted;
      broken.loft!.sections[0]!.loops[0]!.curve.phaseIntervals = [0];
      const before = structuredClone(converted);
      assert.throws(
        () => AutoMovieRecoveryCurveConversion.rebindRecoveryCurveAuthorities(original, converted),
        /phase/u,
      );
      assert.deepEqual(converted, before);
    }
  });

  test("refuses a surface that does not share its curve's controls", (): void => {
    const original: IAutoMovieRecoveryCurveBundle = record(moved);
    assert.throws(
      () => rebindRecoveryCurveAuthorities(original, record(moved)),
      /do not share their declared curve authority/u,
    );
  });

  test("refuses a binding to a curve the publication does not name", (): void => {
    assert.throws(
      () => rebindRecoveryCurveAuthorities(record(edge, "missing"), record(moved, "missing")),
      /names no unique saved curve/u,
    );
  });
});
