import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoverySupportFit,
  IAutoMovieRecoverySupportFitPolicy,
} from "../contracts";

import { recoveryReasons } from "../test/recoveryReasons";
import { fitRecoveryImageSupportLoft } from "./fitRecoveryImageSupportLoft";
import { measureRecoverySupportCandidate } from "./measureRecoverySupportCandidate";

describe("fitRecoveryImageSupportLoft", (): void => {
  const support: IAutoMovieRecoverySupportFitPolicy = {
    family: "finite-view-convex-support",
    maxViews: 3,
    maxRows: 12,
    maxSpans: 1,
    maximumResidualPx: 1,
    minimumSplineRatio: 0.01,
    generation: {
      tolerance: 0.01,
      maxPlanes: 64,
      maxEvents: 10_000,
      maxCells: 10_000,
      maxVertices: 10_000,
      minimumDirectionSine: 0.01,
    },
  };

  test("reports only the qualified lateral fit from witnessed supports", (): void => {
    const result = fitRecoveryImageSupportLoft(measuredSections(), support);
    assert.ok(result.success && result.type === "partial", recoveryReasons(result).join(" "));
    assert.deepEqual(recoveryReasons(result), [
      "Finite-view convex section approximation with supplied cameras and asserted rigidity; hidden concavity, caps and interior remain unobserved",
      "Common-domain interpolation and fitted supports are conditional on segmentation/calibration; true enclosure is not certified",
      "Boundary events and canonical incidence are binary64 numerical constructions, not interval certificates",
    ]);
  });

  test("retains the accepted support fit and coverage warnings at transfer", (): void => {
    const completed: ReturnType<typeof fitRecoveryImageSupportLoft> = fitRecoveryImageSupportLoft(measuredSections(), support);
    assert.ok(completed.success);
    const controller: AbortController = new AbortController();
    const result: ReturnType<typeof fitRecoveryImageSupportLoft> = fitRecoveryImageSupportLoft(measuredSections(), support, {
      cancelled: (): boolean => controller.signal.aborted,
      onProgress: (phase: string): void => {
        if (phase === "support-profile-candidate") controller.abort();
      },
    });
    assert.ok(!result.success && result.type === "cancelled");
    assert.equal(result.errors[0]?.path, "support-fit-transfer");
    assert.deepEqual(result.value, completed.value);
    assert.deepEqual(result.warnings, completed.warnings);
  });

  test("fits a line or a parabola when the views share two or three heights", (): void => {
    for (const count of [3, 2]) {
      const observation: IAutoMovieRecoveryImageObservation = measuredSections();
      for (const view of observation.views) view.rows.splice(count);
      const result = fitRecoveryImageSupportLoft(observation, support);
      assert.ok(!result.success && result.type === "partial");
      assert.match(recoveryReasons(result).join(" "), new RegExp(`${count} common heights, and one cubic span needs 4`, "u"));
      assertOffsets(result.value, 0.02);
    }
    const single: IAutoMovieRecoveryImageObservation = measuredSections();
    for (const view of single.views) view.rows.splice(1);
    assertRefusal(fitRecoveryImageSupportLoft(single, support), /insufficient-heights: a loft runs between two heights/u, "one row");
  });

  test("returns the closest supports when no allowed span count meets the residual", (): void => {
    const observation: IAutoMovieRecoveryImageObservation = measuredSections();
    // One cubic through five rows cannot follow a single step of one pixel.
    for (const view of observation.views) {
      view.rows.push({ yMm: 55, lowerMm: -20, upperMm: 20, runs: 1 });
      [view.rows[2]!.lowerMm, view.rows[2]!.upperMm] = [-30, 30];
    }
    const result = fitRecoveryImageSupportLoft(observation, { ...support, maxRows: 15, maximumResidualPx: 0.1 });
    assert.ok(!result.success && result.type === "partial");
    assert.deepEqual(result.errors.map(({ path }) => path), ["$input.policy.maximumResidualPx"]);
    assert.match(result.errors[0]!.reason, /^support-fit-budget-exhausted/u);
    // A cubic over five equal steps leaves the residual (1, -4, 6, -4, 1) / 70 times
    // the fourth difference, which is 6 pixels here: 36/70 of a pixel in the middle.
    assert.ok(Math.abs(result.value.maximumResidualPx - 36 / 70) < 1e-9, String(result.value.maximumResidualPx));
  });

  test("fits with an assumed count, residual or threshold where the stated one has no meaning", (): void => {
    const { value } = fitRecoveryImageSupportLoft(measuredSections(), support);
    for (const key of ["maxViews", "maxRows", "maxSpans", "maximumResidualPx", "minimumSplineRatio"] as const) {
      const result = fitRecoveryImageSupportLoft(measuredSections(), { ...support, [key]: 0 });
      assert.ok(!result.success && result.type === "partial", key);
      assert.deepEqual(result.errors.map(({ path }) => path), [`$input.policy.${key}`]);
      assert.deepEqual(result.value, value, key);
    }
  });

  test("returns the original pixel chart finding with the fit of the other rows", (): void => {
    const observation: IAutoMovieRecoveryImageObservation = measuredSections();
    const row = observation.views[0]!.rows[0]!;
    row.lowerMm! += 0.1;
    const result = fitRecoveryImageSupportLoft(observation, support);
    assert.ok(!result.success && result.type === "partial");
    assertOffsets(result.value, 0.02);
    assert.equal(result.errors[0]?.kind, "admission");
    assert.equal(result.errors[0]?.path, "$input.views[0].rows[0]");
    assert.equal(result.errors[0]?.value, row);
  });

  test("generates with an assumed control where the stated one has no meaning", (): void => {
    const { value } = fitRecoveryImageSupportLoft(measuredSections(), support);
    const invalid: readonly [keyof IAutoMovieRecoverySupportFitPolicy["generation"], number][] = [
      ["tolerance", 0],
      ["tolerance", -1],
      ["minimumDirectionSine", 0],
      ["minimumDirectionSine", 1],
      ["maxPlanes", 0],
      ["maxPlanes", -1],
      ["maxCells", 0],
      ["maxCells", -1],
      ["maxVertices", 0],
      ["maxVertices", -1],
      ["maxEvents", -1],
    ];
    for (const [key, stated] of invalid) {
      const result = fitRecoveryImageSupportLoft(
        measuredSections(),
        { ...support, generation: { ...support.generation, [key]: stated } },
      );
      assert.ok(!result.success && result.type === "partial", key);
      assert.deepEqual(result.errors.map(({ path }) => path), [`$input.policy.generation.${key}`]);
      assert.deepEqual(result.value.recipe, value?.recipe, key);
    }
  });

  test("preserves Engine vertex exhaustion and transfers no recovered value", (): void => {
    const result = fitRecoveryImageSupportLoft(measuredSections(), { ...support, generation: { ...support.generation, maxVertices: 3 } });
    assertRefusal(
      result,
      /support-vertex-budget-exhausted: the next interval exceeds the maximum number of render vertices/u,
      "three vertices cannot encode the supported section",
    );
    const finding = result.success ? undefined : result.errors[0];
    assert.ok(finding?.kind === "geometry");
    assert.deepEqual(
      [finding.source.kind, finding.source.path, finding.source.value],
      ["surface", "$input.maxVertices", 3],
    );
  });

  test("refuses a plane budget below both supports of every view", (): void => {
    // Three views keep six oriented supports, so five planes cannot hold them.
    assertRefusal(
      fitRecoveryImageSupportLoft(measuredSections(), { ...support, generation: { ...support.generation, maxPlanes: 5 } }),
      /support-plane-budget-exhausted/u,
      "five planes",
    );
  });

  test("returns cancelled before fitting and failed when the probe throws", (): void => {
    const cancelled = fitRecoveryImageSupportLoft(measuredSections(), support, { cancelled: (): boolean => true });
    assert.deepEqual(
      [cancelled.operator, cancelled.success, cancelled.type, cancelled.value, recoveryReasons(cancelled)],
      ["image-support-loft-v1", false, "cancelled", null, ["Cancelled before support fitting"]],
    );
    const failed = fitRecoveryImageSupportLoft(measuredSections(), support, {
      cancelled: (): boolean => {
        throw new Error("probe broke");
      },
    });
    assert.deepEqual(
      [failed.operator, failed.success, failed.type, failed.value, recoveryReasons(failed)],
      ["image-support-loft-v1", false, "failed", null, ["probe broke"]],
    );
  });

  test("walks sorted support loft spans linearly with left-inclusive boundaries and last-span fallback", (): void => {
    for (const spanCount of [8, 16]) {
      let upperReads: number = 0;
      const spans = Array.from({ length: spanCount }, (_, i) => {
        const lowerY = i / 64;
        const upperY = (i + 1) / 64;
        return {
          interval: {
            lowerY,
            get upperY(): number {
              ++upperReads;
              return upperY;
            },
          },
          offsets: [
            [0.03125, 0.03125, 0.03125, 0.03125],
            [0.03125, 0.03125, 0.03125, 0.03125],
          ],
        };
      });
      const loft = {
        planes: [
          { normal: [1, 0] as [number, number] },
          { normal: [-1, 0] as [number, number] },
        ],
        spans,
      } as unknown as Parameters<typeof measureRecoverySupportCandidate>[0];
      // Two ordered rows per span including exact upper boundary, plus one past last span.
      const samples = [
        ...Array.from({ length: spanCount }, (_, i) => [
          { yMm: (i + 0.5) * 15.625, values: [31.25, 31.25] },
          { yMm: (i + 1) * 15.625, values: [31.25, 31.25] },
        ]).flat(),
        { yMm: (spanCount + 0.5) * 15.625, values: [31.25, 31.25] },
      ];
      const measured = measureRecoverySupportCandidate(
        loft,
        samples,
        [10],
        () => ({
          success: true,
          value: [
            { point: [0.03125, 0] },
            { point: [-0.03125, 0] },
          ],
        }) as unknown as ReturnType<Parameters<typeof measureRecoverySupportCandidate>[3]>,
        1,
      );
      assert.ok(measured.success);
      assert.ok(measured.value <= 1e-12, String(measured.value));
      // Each span's upperY is read exactly once across all sorted rows (vs ~spanCount^2 from findIndex).
      assert.equal(upperReads, spanCount);
    }
  });

  /** Every plane stands at one distance from the axis, in metres. */
  function assertOffsets(value: IAutoMovieRecoverySupportFit, distance: number): void {
    for (const span of value.recipe.loft.spans)
      for (const offset of span.offsets.flat())
        assert.ok(Math.abs(offset - distance) < 1e-12, String(offset));
  }

  function assertRefusal(result: IAutoMovieRecoveryResult<unknown>, diagnostic: RegExp, label: string): void {
    assert.equal(result.type, "refused", label);
    assert.equal(result.success, false, label);
    assert.equal(result.value, null, label);
    assert.match(recoveryReasons(result).join(" "), diagnostic, label);
  }

  /** Three supplied orthographic views of four constant-width support rows. */
  function measuredSections(): IAutoMovieRecoveryImageObservation {
    return {
      objectId: "four-constant-support-rows",
      frame: "registered-millimetres",
      views: [0, Math.PI / 4, Math.PI / 2].map(
        (azimuthRadians: number, index: number): IAutoMovieRecoveryImageObservation["views"][number] => ({
          id: "section-view-" + index,
          sourceSha256: String(index).repeat(64),
          pixelProvenance: "authored dense orthographic support rows",
          width: 10,
          height: 6,
          camera: {
            type: "horizontal-orthographic",
            calibration: "supplied",
            azimuthRadians,
            pixelPitchMm: 10,
            principalPointPx: [5, 6],
          },
          quantizationMm: 5,
          outlines: [],
          // Rows 4 to 1 have increasing centres, while columns 3 and 7
          // provide the two interior pixel edges in the supplied chart.
          rows: [15, 25, 35, 45].map((yMm: number) => ({ yMm, lowerMm: -20, upperMm: 20, runs: 1 })),
        }),
      ),
    };
  }
});
