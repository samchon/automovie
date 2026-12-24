import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryImageObservation } from "@automovie/interface";

import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { prepareRecoveryImageSupports } from "./prepareRecoveryImageSupports";

describe("prepareRecoveryImageSupports", (): void => {
  const limits = { maxViews: 3, maxRows: 16 };

  test("intersects the view stations and reads each support at every common station", (): void => {
    const result = requireRecoveryValue(prepareRecoveryImageSupports(
      observation([
        [25, 65, (k: number) => [k % 2 ? -20 : -10, 20]],
        [35, 75, () => [-30, 10]],
        [35, 65, () => [-10, 30]],
      ]),
      limits,
    ));
    // Rows 25..65, 35..75 and 35..65 share only the interval [35, 65].
    assert.equal(result.lower, 35);
    assert.equal(result.upper, 65);
    assert.deepEqual(result.stations, [35, 45, 55, 65]);
    assert.deepEqual(
      result.supports[0].map((s) => [s.lowerMm, s.upperMm]),
      [[-20, 20], [-10, 20], [-20, 20], [-10, 20]],
    );
    assert.deepEqual(result.supports[1], Array.from({ length: 4 }, () => ({ lowerMm: -30, upperMm: 10 })));
    assert.deepEqual(result.supports[2], Array.from({ length: 4 }, () => ({ lowerMm: -10, upperMm: 30 })));
    // Azimuth 0 looks along +x and azimuth pi/2 along +y.
    assert.deepEqual(result.directions[0], { c: 1, s: 0 });
    assert.equal(result.directions[1].s, 1);
    assert.ok(Math.abs(result.directions[1].c) < 1e-15);
  });

  test("prepares any number of common stations and refuses disjoint intervals", (): void => {
    const full = (): [number, number] => [-20, 20];
    const disjoint = prepareRecoveryImageSupports(observation([[25, 55, full], [65, 95, full], [25, 55, full]]), limits);
    assert.ok(!disjoint.success);
    assert.equal(disjoint.value, null);
    assert.match(disjoint.errors[0]!.reason, /missing-common-support/u);
    // The views share [45, 55], two stations.
    const short = requireRecoveryValue(prepareRecoveryImageSupports(observation([[25, 55, full], [45, 75, full], [25, 55, full]]), limits));
    assert.deepEqual(short.stations, [45, 55]);
  });

  test("leaves out heights whose edge the picture cuts and reads several runs by their outer edges", (): void => {
    const full = (): [number, number] => [-20, 20];
    const cut = observation([[25, 65, full], [25, 65, full], [25, 65, full]]);
    cut.views[1]!.rows[0]!.lowerMm = null;
    cut.views[2]!.rows[2]!.upperMm = null;
    const result = requireRecoveryValue(prepareRecoveryImageSupports(cut, limits));
    assert.deepEqual([result.lower, result.upper, result.stations], [35, 65, [35, 55, 65]]);
    assert.deepEqual(result.supports[1]!.length, 3);
    const holed = observation([[25, 65, full], [25, 65, full], [25, 65, full]]);
    holed.views[1]!.rows[2]!.runs = 2;
    const outer = prepareRecoveryImageSupports(holed, limits);
    assert.ok(!outer.success && outer.value !== null);
    assert.deepEqual(outer.errors.map(({ path }) => path), ["$input.views[1].rows[2]"]);
    assert.match(outer.errors[0]!.reason, /several-sections: .*; 1 of 5 rows$/u);
    assert.deepEqual(outer.value.stations, [25, 35, 45, 55, 65]);
    assert.deepEqual(outer.value.supports[1]![2], { lowerMm: -20, upperMm: 20 });
  });

  test("leaves out rows off the chart and names a gap between the others", (): void => {
    const full = (): [number, number] => [-20, 20];
    const input = observation([[25, 65, full], [25, 65, full], [25, 65, full]]);
    const rows = input.views[0]!.rows;
    rows[1]!.lowerMm = -19;
    rows[4]!.yMm = 55;
    const result = prepareRecoveryImageSupports(input, limits);
    assert.ok(!result.success && result.value !== null);
    assert.deepEqual(
      result.errors.map(({ path, reason }) => [path, reason.split(":")[0]]),
      [
        ["$input.views[0].rows[1]", "invalid-pixel-support"],
        ["$input.views[0].rows[2]", "disconnected-rows"],
        ["$input.views[0].rows[4]", "invalid-observation"],
      ],
    );
    assert.equal(result.errors[0]!.value, rows[1]);
    // The first view ends at 55 and has no row at 35, where its edges run straight.
    assert.deepEqual(result.value.stations, [25, 35, 45, 55]);
    assert.deepEqual(result.value.supports[0]![1], { lowerMm: -20, upperMm: 20 });
  });

  test("keeps views with a wrong name, hash or quantization and leaves out one without a chart", (): void => {
    const full = (): [number, number] => [-20, 20];
    const valid = observation([[25, 55, full], [35, 55, full], [25, 55, full]]);
    const [first, second, third] = valid.views;
    const kept = requireRecoveryValue(prepareRecoveryImageSupports(valid, limits));
    const cases: [IAutoMovieRecoveryImageObservation, string][] = [
      [{ ...valid, objectId: " " }, "$input.objectId"],
      [{ ...valid, views: [first!, { ...second!, id: first!.id }, third!] }, "$input.views[1].id"],
      [{ ...valid, views: [{ ...first!, sourceSha256: "none" }, second!, third!] }, "$input.views[0].sourceSha256"],
      [{ ...valid, views: [{ ...first!, pixelProvenance: "" }, second!, third!] }, "$input.views[0].pixelProvenance"],
      [{ ...valid, views: [{ ...first!, quantizationMm: 10 }, second!, third!] }, "$input.views[0].quantizationMm"],
    ];
    for (const [input, path] of cases) {
      const result = prepareRecoveryImageSupports(input, limits);
      assert.ok(!result.success, path);
      assert.deepEqual(result.errors.map((finding) => finding.path), [path]);
      assert.deepEqual(result.value, kept, path);
    }
    const chartless = prepareRecoveryImageSupports(
      { ...valid, views: [first!, { ...second!, camera: { ...second!.camera, pixelPitchMm: 0 } }, third!] },
      limits,
    );
    assert.ok(!chartless.success && chartless.value !== null);
    assert.deepEqual(chartless.errors.map(({ path }) => path), ["$input.views[1].camera.pixelPitchMm"]);
    // Without the second view, whose rows start at 35, the others share 25 too.
    assert.deepEqual(chartless.value.stations, [25, 35, 45, 55]);
    assert.deepEqual(chartless.value.directions, [kept.directions[0], kept.directions[2]]);
  });

  test("gives no supports for fewer than two views or beyond a stated budget", (): void => {
    const full = (): [number, number] => [-20, 20];
    const valid = observation([[25, 55, full], [25, 55, full], [25, 55, full]]);

    const cases: [IAutoMovieRecoveryImageObservation, typeof limits, RegExp][] = [
      [{ ...valid, views: valid.views.slice(0, 1) }, limits, /invalid-image-support/u],
      [valid, { ...limits, maxViews: 2 }, /invalid-image-support/u],
      // Three views of four rows are twelve rows.
      [valid, { ...limits, maxRows: 11 }, /budget-exhausted/u],
    ];
    for (const [input, budget, reason] of cases) {
      const refused = prepareRecoveryImageSupports(input, budget);
      assert.ok(!refused.success);
      assert.equal(refused.value, null);
      assert.match(refused.errors[0]!.reason, reason);
    }
    const unlimited = prepareRecoveryImageSupports(valid, { maxViews: 0, maxRows: -1 });
    assert.ok(!unlimited.success);
    assert.deepEqual(unlimited.errors.map(({ path }) => path), ["$input.limits.maxViews", "$input.limits.maxRows"]);
    const limited = prepareRecoveryImageSupports(valid, limits);
    assert.ok(limited.success);
    assert.deepEqual(unlimited.value, limited.value);
  });

  /**
   * Three views at azimuths 0, pi/2 and pi on a 10 mm pitch chart whose
   * principal point (5, 12) puts rows y = 25..105 on integer pixel rows.
   */
  function observation(
    spans: readonly [number, number, (k: number) => [number, number]][],
  ): IAutoMovieRecoveryImageObservation {
    return {
      objectId: "common-support",
      frame: "registered-millimetres",
      views: spans.map(([first, last, width], index: number): IAutoMovieRecoveryImageObservation["views"][number] => ({
        id: "view-" + index,
        sourceSha256: String(index).repeat(64),
        pixelProvenance: "authored dense orthographic support rows",
        width: 10,
        height: 12,
        camera: {
          type: "horizontal-orthographic",
          calibration: "supplied",
          azimuthRadians: (index * Math.PI) / 2,
          pixelPitchMm: 10,
          principalPointPx: [5, 12],
        },
        quantizationMm: 5,
        outlines: [],
        rows: Array.from({ length: (last - first) / 10 + 1 }, (_, k: number) => {
          const [lowerMm, upperMm] = width(k);
          return { yMm: first + 10 * k, lowerMm, upperMm, runs: 1 };
        }),
      })),
    };
  }
});
