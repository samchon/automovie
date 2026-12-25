import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryImageFit,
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

  test("fits with an assumed count, residual or threshold where the stated one has no meaning", (): void => {
    const { value } = fitRecoveryImageLoft(measuredSections(), ellipse);
    for (const [key, stated] of [
      ["maxViews", 0],
      ["maxRows", 0],
      ["maxSpans", 0],
      ["maximumResidualPx", 0],
      ["minimumSplineRatio", 0],
      ["minimumDirectionRatio", 0],
      ["minimumDirectionRatio", 1],
    ] as const) {
      const result = fitRecoveryImageLoft(measuredSections(), { ...ellipse, [key]: stated });
      assert.ok(!result.success && result.type === "partial", key);
      assert.deepEqual(result.errors.map(({ path }) => path), [`$input.policy.${key}`]);
      assert.deepEqual(result.value, value, key);
    }
  });

  test("fits two views without a check of the family and refuses one view or more than the budget", (): void => {
    const observation: IAutoMovieRecoveryImageObservation = measuredSections();
    const [front, , side] = observation.views;
    const result = fitRecoveryImageLoft({ ...observation, views: [front!, side!] }, ellipse);
    assert.ok(result.success, recoveryReasons(result).join(" "));
    assertRound(result.value, [0.015, 0.045]);
    assert.ok(recoveryReasons(result).some((reason: string): boolean => reason.startsWith("insufficient-directions")));
    assertRefusal(
      fitRecoveryImageLoft({ ...observation, views: [front!] }, ellipse),
      /invalid-image-support:/u,
      "one view",
    );
    assertRefusal(fitRecoveryImageLoft(observation, { ...ellipse, maxViews: 2 }), /invalid-image-support:/u, "budget of two");
  });

  test("fits a line or a parabola when the views share two or three heights", (): void => {
    for (const count of [3, 2]) {
      const observation: IAutoMovieRecoveryImageObservation = measuredSections();
      for (const view of observation.views) view.rows.splice(count);
      const result = fitRecoveryImageLoft(observation, ellipse);
      assert.ok(!result.success && result.type === "partial");
      assert.match(recoveryReasons(result).join(" "), new RegExp(`${count} common heights, and one cubic span needs 4`, "u"));
      assertRound(result.value, [0.015, count === 3 ? 0.035 : 0.025]);
    }
    const single: IAutoMovieRecoveryImageObservation = measuredSections();
    for (const view of single.views) view.rows.splice(1);
    assertRefusal(fitRecoveryImageLoft(single, ellipse), /insufficient-heights: a loft runs between two heights/u, "one row");
  });

  test("fits an unnamed object in an unnamed frame", (): void => {
    const result = fitRecoveryImageLoft({ ...measuredSections(), objectId: " ", frame: "" }, ellipse);
    assert.ok(!result.success && result.type === "partial");
    assert.deepEqual(result.errors.map(({ path }) => path), ["$input.objectId", "$input.frame"]);
    assert.deepEqual([result.value.recipe.objectId, result.value.recipe.frame], ["unnamed-object", "unnamed-frame"]);
    assertRound(result.value, [0.015, 0.045]);
  });

  test("returns the closest sections when the views fit no ellipse", (): void => {
    const observation: IAutoMovieRecoveryImageObservation = measuredSections();
    // Radii of 20 mm at 0 and 90 degrees need 20 mm at 45 degrees too, not 40 mm.
    for (const row of observation.views[1]!.rows) [row.lowerMm, row.upperMm] = [-40, 40];
    const result = fitRecoveryImageLoft(observation, ellipse);
    assert.ok(!result.success && result.type === "partial");
    assert.deepEqual(
      result.errors.map(({ path, reason }) => [path, reason.split(":")[0]]),
      [
        ["$input.policy.maximumResidualPx", "unsupported-family"],
        ["$input.policy.maximumResidualPx", "fit-budget-exhausted"],
      ],
    );
    // The squared radii r^2 of both axes are equal. The least squares fit of the
    // squared half widths 400, 1600, 400 to r^2 is their mean 800, so the view at
    // 45 degrees misses 40 - sqrt(800) mm.
    assert.ok(Math.abs(result.value.familyResidualPx - (40 - Math.sqrt(800)) / 10) < 1e-9);
    assert.ok(Math.abs(result.value.maximumResidualPx - result.value.familyResidualPx) < 1e-9);
  });

  test("leaves out heights where no ellipse has the measured widths", (): void => {
    const observation: IAutoMovieRecoveryImageObservation = measuredSections();
    // At 45 degrees r^2 sin^2 needs 2 * 100 - 1600 < 0 behind a 40 mm front.
    observation.views[0]!.rows[3] = { yMm: 45, lowerMm: -40, upperMm: 40, runs: 1 };
    observation.views[1]!.rows[3] = { yMm: 45, lowerMm: -10, upperMm: 10, runs: 1 };
    const result = fitRecoveryImageLoft({ ...observation, views: observation.views.slice(0, 2) }, ellipse);
    assert.ok(!result.success && result.type === "partial");
    assert.match(result.errors[0]!.reason, /inconsistent-support: .* at 1 of 4 heights/u);
    assert.deepEqual(result.errors[0]!.value, { heightsMm: [45] });
    assertRound(result.value, [0.015, 0.035]);
  });

  test("reports the original view row off its metric pixel chart and fits the others", (): void => {
    const observation: IAutoMovieRecoveryImageObservation = measuredSections();
    const row = observation.views[0]!.rows[0]!;
    row.lowerMm! += 0.1;
    const result = fitRecoveryImageLoft(observation, ellipse);
    assert.ok(!result.success && result.type === "partial");
    assertRound(result.value, [0.025, 0.045]);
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

  /** One span of a centred cylinder with a radius of 20 mm between two heights in metres. */
  function assertRound(value: IAutoMovieRecoveryImageFit, [lowerY, upperY]: [number, number]): void {
    assert.equal(value.recipe.loft.spans.length, 1);
    const [span] = value.recipe.loft.spans;
    assert.ok(Math.abs(span!.interval.lowerY - lowerY) < 1e-12 && Math.abs(span!.interval.upperY - upperY) < 1e-12);
    for (const [controls, expected] of [[span!.radiusX, 0.02], [span!.radiusZ, 0.02], [span!.centreX, 0], [span!.centreZ, 0]] as const)
      for (const control of controls) assert.ok(Math.abs(control - expected) < 1e-12, `${control} for ${expected}`);
  }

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
