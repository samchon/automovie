import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryTensorFamiliesInput,
  IAutoMovieRecoveryTensorFamily,
} from "../contracts";

import { recoveryPrismOracle } from "../test/recovery/recoveryPrismOracle";
import { realizeRecoveryTensorFamilies } from "./realizeRecoveryTensorFamilies";

describe("realizeRecoveryTensorFamilies", (): void => {
  /** The prism with both squares republished on a normalized phase, controls unchanged. */
  function bundle(unsupported: boolean = false): IAutoMovieRecoveryTensorFamiliesInput {
    const input: recoveryPrismOracle.Input = recoveryPrismOracle.makeInput(unsupported);
    const normalize = (curve: IAutoMovieCubicBezierCurve64): IAutoMovieCubicBezierCurve64 => ({
      ...curve,
      phaseUnit: "normalized",
      phaseIntervals: [0.25, 0.25, 0.25, 0.25],
    });
    return {
      ...input,
      loft: {
        ...input.loft,
        sections: input.loft.sections.map((section) => ({
          ...section,
          loops: section.loops.map((loop) => ({ ...loop, curve: normalize(loop.curve) })),
        })),
      },
    };
  }
  /** Cubic rows at both saved ends, followed by the two interior rows of the straight wall. */
  function family(source: IAutoMovieRecoveryTensorFamiliesInput, id: string = "wall"): IAutoMovieRecoveryTensorFamily {
    const ends = source.loft.sections.map((section) => section.loops[0].curve);
    const rows: IAutoMovieCubicBezierCurve64[] = [
      ...ends,
      recoveryPrismOracle.ring(2 / 3, 0, "lower"),
      recoveryPrismOracle.ring(4 / 3, 0, "upper"),
    ];
    return {
      id,
      geometry: {
        type: "bicubic-atlas",
        topologyDomain: id,
        controls: rows.flatMap((curve) => curve.spans.flatMap((span) => span.map(([x, y, z]) => ({ x: x * 0.001, y: y * 0.001, z: z * 0.001 })))),
        patches: [0, 1, 2, 3].map((span: number) => ({
          id: `side.${span}`,
          controlIds: [0, 32, 48, 16].flatMap((row: number): number[] =>
            [0, 1, 2, 3].map((column: number): number => row + 4 * span + column),
          ),
        })),
        tolerance: 1e-6,
        maxCells: 64,
        maxVertices: 1024,
      },
      replacedGroups: [{ interval: 0, group: 0 }],
      boundaries: ends.map((curve, end: number) => ({
        curveName: curve.name,
        controlIds: [0, 1, 2, 3].map((span: number): number[] => [0, 1, 2, 3].map((k: number): number => 16 * end + 4 * span + k)),
        phaseIntervals: [0.25, 0.25, 0.25, 0.25],
      })),
    };
  }

  test("realizes nothing for a bundle without families", (): void => {
    const empty = realizeRecoveryTensorFamilies(recoveryPrismOracle.makeInput(false));
    assert.deepEqual([empty.parts, empty.construction, [...empty.replacements], empty.reports], [[], [], [], []]);
  });

  test("delegates the owned group and reports both end curves", (): void => {
    const source = bundle();
    const realized = realizeRecoveryTensorFamilies({ ...source, tensorFamilies: [family(source)] });
    assert.deepEqual([...realized.replacements], [["0:0", "wall"]]);
    assert.equal(realized.reports.length, 1);
    const [report] = realized.reports;
    assert.deepEqual([report.id, report.delegatedGroups, report.endCurves], ["wall", [{ interval: 0, group: 0 }], ["square.0", "square.2"]]);
    assert.equal(report.complete, true);
    assert.deepEqual(realized.parts.map(({ id }) => id), ["wall"]);
    assert.equal(realized.construction.length, 32);
  });

  test("keeps the original group when no patch can replace it", (): void => {
    const source: IAutoMovieRecoveryTensorFamiliesInput = bundle();
    const wall: IAutoMovieRecoveryTensorFamily = family(source);
    const realized: ReturnType<typeof realizeRecoveryTensorFamilies> = realizeRecoveryTensorFamilies({
      ...source,
      tensorFamilies: [{ ...wall, geometry: { ...wall.geometry, patches: [] } }],
    });
    assert.deepEqual([...realized.replacements], []);
    assert.equal(realized.reports.length, 1);
    const [report] = realized.reports;
    assert.deepEqual(report.delegatedGroups, []);
    assert.deepEqual(report.endCurves, ["square.0", "square.2"]);
    assert.deepEqual([realized.parts, realized.construction, report.complete], [[], [], false]);
    assert.ok(report.realization && !report.realization.success);
    assert.equal(report.realization.errors[0]!.path, "$input.patches");
  });

  test("leaves the walls to the loft when a family does not own one ordinary chain bound to its saved end curves", (): void => {
    const source = bundle();
    const valid: IAutoMovieRecoveryTensorFamily = family(source);
    const refuse = (
      families: IAutoMovieRecoveryTensorFamily[],
      pattern: RegExp,
      input: IAutoMovieRecoveryTensorFamiliesInput = source,
    ): void => {
      const realized = realizeRecoveryTensorFamilies({ ...input, tensorFamilies: families });
      const report = realized.reports.at(-1)!;
      assert.match(report.diagnostics[0]!, pattern);
      assert.deepEqual([report.delegatedGroups, report.complete], [[], false]);
      // Only a family before the wrong one owns a group and gives a part.
      assert.equal(realized.replacements.size, families.length - 1);
      assert.equal(realized.parts.length, families.length - 1);
    };
    refuse([valid, family(source)], /Unique tensor family identities/u);
    refuse([valid, family(source, "second")], /partition supported ordinary groups/u);
    refuse([{ ...valid, geometry: { ...valid.geometry, topologyDomain: "other" } }], /Unique tensor family identities/u);
    refuse([{ ...valid, replacedGroups: [] }], /Unique tensor family identities/u);
    refuse([{ ...valid, boundaries: [valid.boundaries[0], valid.boundaries[0]] }], /name the actual first and last/u);
    refuse([{ ...valid, boundaries: valid.boundaries.map((b) => ({ ...b, phaseIntervals: [0.5, 0.5] })) }], /saved contour authority disagree/u);
    const shifted = { ...valid.geometry, controls: valid.geometry.controls.map((p, k: number) => (k === 5 ? { ...p, x: p.x + 1e-3 } : p)) };
    refuse([{ ...valid, geometry: shifted }], /forward unit authority/u);
    const declared = bundle(true);
    refuse([{ ...family(declared), replacedGroups: [{ interval: 0, group: 1 }] }], /partition supported ordinary groups/u, declared);
  });
});
