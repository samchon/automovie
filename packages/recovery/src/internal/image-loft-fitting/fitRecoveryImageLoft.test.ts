import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryImageFitPolicy,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import type { RecoveryExtentRefusal } from "../profile-fitting/RecoveryExtentRefusal";
import { recoveryReasons } from "../test/recoveryReasons";
import { fitRecoveryImageLoft } from "./fitRecoveryImageLoft";

describe("fitRecoveryImageLoft", (): void => {
  const ellipse: IAutoMovieRecoveryImageFitPolicy = {
    family: "aligned-elliptical-sections",
    maxViews: 3,
    maxRows: 12,
    maxSpans: 1,
    maximumResidualPx: 1,
    minimumDirectionRatio: 0.01,
    minimumSplineRatio: 0.01,
  };

  test("refuses invalid shared counts, residual and rank limits", (): void => {
    for (const key of ["maxViews", "maxRows", "maxSpans", "maximumResidualPx", "minimumSplineRatio"] as const)
      assertRefusal(fitRecoveryImageLoft(measuredSections(), { ...ellipse, [key]: 0 }), /invalid-image-fit:/u, key);
  });

  test("refuses an elliptic fit with a zero or unit direction threshold", (): void => {
    for (const minimumDirectionRatio of [0, 1])
      assertRefusal(
        fitRecoveryImageLoft(measuredSections(), { ...ellipse, minimumDirectionRatio }),
        /invalid-image-fit:/u,
        String(minimumDirectionRatio),
      );
  });

  test("refuses fewer than three views and more views than the budget", (): void => {
    const observation: IAutoMovieRecoveryImageObservation = measuredSections();
    assertRefusal(
      fitRecoveryImageLoft({ ...observation, views: observation.views.slice(0, 2) }, ellipse),
      /invalid-image-fit:/u,
      "two views",
    );
    assertRefusal(fitRecoveryImageLoft(observation, { ...ellipse, maxViews: 2 }), /invalid-image-fit:/u, "budget of two");
  });

  test("says how many heights a cubic span needs when the views share fewer", (): void => {
    const observation: IAutoMovieRecoveryImageObservation = measuredSections();
    for (const view of observation.views) view.rows.splice(3);
    assertRefusal(fitRecoveryImageLoft(observation, ellipse), /3 common heights, and one cubic span needs 4/u, "three rows");
  });

  test("refuses an unnamed object or frame", (): void => {
    assertRefusal(fitRecoveryImageLoft({ ...measuredSections(), objectId: " " }, ellipse), /invalid-image-fit:/u, "object");
    assertRefusal(fitRecoveryImageLoft({ ...measuredSections(), frame: "" }, ellipse), /invalid-image-fit:/u, "frame");
  });

  test("reports the original view row rejected by its metric pixel chart", (): void => {
    const observation: IAutoMovieRecoveryImageObservation = measuredSections();
    const row = observation.views[0]!.rows[0]!;
    row.lowerMm! += 0.1;
    const result = fitRecoveryImageLoft(observation, ellipse);
    assert.ok(!result.success && result.type === "refused");
    assert.equal(result.value, null);
    assert.equal(result.errors[0]?.kind, "admission");
    assert.equal(result.errors[0]?.path, "$input.views[0].rows[0]");
    assert.equal(result.errors[0]?.value, row);
  });

  test("returns cancelled before fitting and failed when the probe throws", (): void => {
    const cancelled = fitRecoveryImageLoft(measuredSections(), ellipse, { cancelled: (): boolean => true });
    assert.deepEqual(
      [cancelled.operator, cancelled.success, cancelled.type, cancelled.value, recoveryReasons(cancelled)],
      ["image-elliptic-loft-v1", false, "cancelled", null, ["Cancelled before image fitting"]],
    );
    const failed = fitRecoveryImageLoft(measuredSections(), ellipse, {
      cancelled: (): boolean => {
        throw new Error("probe broke");
      },
    });
    assert.deepEqual(
      [failed.operator, failed.success, failed.type, failed.value, recoveryReasons(failed)],
      ["image-elliptic-loft-v1", false, "failed", null, ["probe broke"]],
    );
  });

  test("retains an accepted elliptic fit on cancellation at transfer", (): void => {
    const completed: ReturnType<typeof fitRecoveryImageLoft> = fitRecoveryImageLoft(measuredSections(), ellipse);
    assert.ok(completed.success);
    let polls: number = 0;
    const result: ReturnType<typeof fitRecoveryImageLoft> = fitRecoveryImageLoft(measuredSections(), ellipse, {
      cancelled: (): boolean => ++polls === 3,
    });
    assert.ok(!result.success);
    assert.equal(result.type, "cancelled");
    assert.deepEqual(result.value, completed.value);
    assert.deepEqual(result.warnings, completed.warnings);
    assert.deepEqual(recoveryReasons(result), ["Cancelled before fit transfer"]);
  });

  test("names the height where a radius falls to zero and fits the waist with more spans", (): void => {
    const policy: typeof ellipse = { ...ellipse, maxRows: 600, maximumResidualPx: 1 };
    const refused: ReturnType<typeof fitRecoveryImageLoft> = fitRecoveryImageLoft(waist(), { ...policy, maxSpans: 1 });
    assert.ok(!refused.success && refused.type === "refused" && refused.value === null);
    const finding: (typeof refused.errors)[number] = refused.errors[0]!;
    assert.ok(finding.kind === "admission" && finding.path === "$input.policy.maxSpans");
    const extent = finding.value as RecoveryExtentRefusal.IExtent;
    assert.equal(extent.profile, "radiusX");
    assert.ok(Math.abs(extent.lowerYMm - 0.5) < 1e-9 && Math.abs(extent.upperYMm - 199.5) < 1e-9);
    assert.ok(extent.lowestMm < 0);
    const fitted: ReturnType<typeof fitRecoveryImageLoft> = fitRecoveryImageLoft(waist(), { ...policy, maxSpans: 8 });
    assert.ok(fitted.value !== null && fitted.value.recipe.loft.spans.length > 1);
  });

  /** A round body of 200 rows whose half width falls from 80 to 1 pixel and back. */
  function waist(): IAutoMovieRecoveryImageObservation {
    const observation: IAutoMovieRecoveryImageObservation = measuredSections();
    return {
      ...observation,
      views: observation.views.map((view: (typeof observation.views)[number]) => ({
        ...view,
        width: 200,
        height: 200,
        camera: { ...view.camera, pixelPitchMm: 1, principalPointPx: [100, 200] },
        quantizationMm: 0.5,
        rows: Array.from({ length: 200 }, (_: unknown, row: number) => {
          const half: number = Math.max(1, Math.round(80 * (Math.abs(row - 99.5) / 100) ** 6));
          return { yMm: row + 0.5, lowerMm: -half, upperMm: half, runs: 1 };
        }),
      })),
    };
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
      cohort: "analytic",
      method: "fixed-background-channel-distance-v1",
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
          rows: [15, 25, 35, 45].map((yMm: number) => ({ yMm, lowerMm: -20, upperMm: 20, runs: 1 })),
        }),
      ),
    };
  }
});
