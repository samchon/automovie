import type {
  IAutoMovieCubicBezierCurve64,
  IAutoMovieRecoveryTensorFamiliesInput,
  IAutoMovieRecoveryTensorFamily,
} from "@automovie/interface";

import { recoveryPrismOracle as prism } from "../../../../../tooling/test-runner/src/support/recovery/recoveryPrismOracle";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { realizeRecoveryTensorFamilies } from "./realizeRecoveryTensorFamilies";

describe("realizeRecoveryTensorFamilies", (): void => {
  /** The prism with both squares republished on a normalized phase, controls unchanged. */
  function bundle(unsupported: boolean = false): IAutoMovieRecoveryTensorFamiliesInput {
    const input: prism.Input = prism.makeInput(unsupported);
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
  /**
   * A family owning group 0:0 whose first 32 controls are both squares' spans in
   * metres; it declares no patches, so the Engine realizes no surface.
   */
  function family(source: IAutoMovieRecoveryTensorFamiliesInput, id: string = "wall"): IAutoMovieRecoveryTensorFamily {
    const ends = source.loft.sections.map((section) => section.loops[0].curve);
    return {
      id,
      geometry: {
        type: "bicubic-atlas",
        topologyDomain: id,
        controls: ends.flatMap((curve) => curve.spans.flatMap((span) => span.map(([x, y, z]) => ({ x: x * 0.001, y: y * 0.001, z: z * 0.001 })))),
        patches: [],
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
    const empty = realizeRecoveryTensorFamilies(prism.makeInput(false));
    assert.deepEqual([empty.parts, empty.construction, [...empty.replacements], empty.reports], [[], [], [], []]);
  });

  test("delegates the owned group and reports both end curves", (): void => {
    const source = bundle();
    const realized = realizeRecoveryTensorFamilies({ ...source, tensorFamilies: [family(source)] });
    assert.deepEqual([...realized.replacements], [["0:0", "wall"]]);
    assert.equal(realized.reports.length, 1);
    const [report] = realized.reports;
    assert.deepEqual([report.id, report.delegatedGroups, report.endCurves], ["wall", [{ interval: 0, group: 0 }], ["square.0", "square.2"]]);
    // Without patches the Engine emits no triangles, so no part or control net is published.
    assert.deepEqual([realized.parts, realized.construction, report.complete], [[], [], false]);
  });

  test("refuses families that do not own one ordinary chain bound to its saved end curves", (): void => {
    const source = bundle();
    const valid: IAutoMovieRecoveryTensorFamily = family(source);
    const refuse = (families: IAutoMovieRecoveryTensorFamily[], pattern: RegExp): void =>
      assert.throws(() => realizeRecoveryTensorFamilies({ ...source, tensorFamilies: families }), pattern);
    refuse([valid, family(source)], /Unique tensor family identities/u);
    refuse([{ ...valid, geometry: { ...valid.geometry, topologyDomain: "other" } }], /Unique tensor family identities/u);
    refuse([{ ...valid, replacedGroups: [] }], /Unique tensor family identities/u);
    refuse([{ ...valid, boundaries: [valid.boundaries[0], valid.boundaries[0]] }], /name the actual first and last/u);
    refuse([{ ...valid, boundaries: valid.boundaries.map((b) => ({ ...b, phaseIntervals: [0.5, 0.5] })) }], /saved contour authority disagree/u);
    const shifted = { ...valid.geometry, controls: valid.geometry.controls.map((p, k: number) => (k === 5 ? { ...p, x: p.x + 1e-3 } : p)) };
    refuse([{ ...valid, geometry: shifted }], /forward unit authority/u);
    const declared = bundle(true);
    assert.throws(
      () => realizeRecoveryTensorFamilies({ ...declared, tensorFamilies: [{ ...family(declared), replacedGroups: [{ interval: 0, group: 1 }] }] }),
      /partition supported ordinary groups/u,
    );
  });
});
