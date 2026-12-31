import { nclose } from "@automovie/config";
import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieRecoveryPhotoEstimate,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryHumanPhotoInput,
  IAutoMovieRecoveryPhotoView,
} from "../contracts";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRecoveryHumanPhoto } from "../../index";
import { measurePhotoSubject } from "../photo-measure/measurePhotoSubject";
import { scalePhotoViews } from "../photo-measure/scalePhotoViews";
import { solvePhotoMeasure } from "../photo-measure/solvePhotoMeasure";
import type { IPhotoFamily } from "../photo-measure/IPhotoFamily";
import type { IPhotoPreparedView } from "../photo-measure/IPhotoPreparedView";
import type { IPhotoRow } from "../photo-measure/IPhotoRow";

// A 1750 mm person. The front photo spans 1750 px from vertex to floor and
// carries a 1000 mm reference over 1000 px, so 1 mm per px. The side photo
// spans 875 px with no reference, so the stature scales it at 2 mm per px.
function front(): IAutoMovieRecoveryPhotoView {
  return {
    type: "front",
    reference: { length: 1000, pixels: 1000 },
    levels: [
      { landmark: "floor", y: 2000, source: "detected" },
      { landmark: "stature", y: 250, source: "detected" },
      { landmark: "acromialHeight", y: 560, source: "detected" },
      { landmark: "waistHeight", y: 900, source: "detected" },
      { landmark: "crotch", y: 1150, source: "detected" },
      { landmark: "malleolus", y: 1930, source: "corrected" },
    ],
    widths: [
      { field: "chestBreadth", left: 850, right: 1150, source: "detected" },
      { field: "hipBreadth", left: 800, right: 1150, source: "detected" },
    ],
  };
}

function side(): IAutoMovieRecoveryPhotoView {
  return {
    type: "side",
    levels: [
      { landmark: "floor", y: 1000, source: "corrected" },
      { landmark: "stature", y: 125, source: "detected" },
      { landmark: "waistHeight", y: 440, source: "detected" },
    ],
    widths: [{ field: "chestDepth", left: 400, right: 520, source: "detected" }],
  };
}

function measure(
  input: IAutoMovieRecoveryHumanPhotoInput,
): IAutoMovieRecoveryHumanPhotoMeasurement {
  const result: IAutoMovieResult<
    IAutoMovieRecoveryHumanPhotoMeasurement,
    IAutoMovieRecoveryError.IAdmission
  > = AutoMovieRecoveryHumanPhoto.measure(input);
  assert.ok(result.success);
  return result.value;
}

function estimate(
  measurement: IAutoMovieRecoveryHumanPhotoMeasurement,
  field: AutoMovieRecoveryHumanPhotoField,
): IAutoMovieRecoveryPhotoEstimate<AutoMovieRecoveryHumanPhotoField> {
  const found: IAutoMovieRecoveryPhotoEstimate<AutoMovieRecoveryHumanPhotoField> | undefined =
    measurement.fields.find(
      (entry: IAutoMovieRecoveryPhotoEstimate<AutoMovieRecoveryHumanPhotoField>): boolean =>
        entry.field === field,
    );
  assert.ok(found !== undefined, field);
  return found;
}

describe("AutoMovieRecoveryHumanPhoto.measure", (): void => {
  test("a corrected scale affects only readings that depend on it", (): void => {
    const ref = front();
    const profile = side();
    function source(stature?: number): string {
      const field = estimate(measure({ views: [ref, profile], stature }), "chestDepth");
      assert.ok(field.type === "measured");
      return field.readings[0]!.source;
    }
    assert.equal(source(), "corrected");
    profile.levels[0]!.source = "detected";
    assert.equal(source(), "detected");
    ref.levels[0]!.source = "corrected";
    assert.equal(source(), "corrected");
    assert.equal(source(1750), "detected");
    profile.reference = { length: 100, pixels: 50 };
    assert.equal(source(), "detected");
  });

  test("scales each photo on its own and averages repeated measures", (): void => {
    const measurement: IAutoMovieRecoveryHumanPhotoMeasurement = measure({
      views: [front(), side()],
    });
    const anatomy: IAutoMovieHumanBodyAnatomy = measurement.anatomy;
    assert.deepEqual(Object.keys(anatomy).sort(), [
      "acromialHeight", "chestBreadth", "chestDepth", "hipBreadth",
      "inseam", "stature", "waistHeight",
    ]);
    // Front: 1750 px at 1 mm/px; the side cannot measure the stature it is scaled by.
    const stature: IAutoMovieRecoveryPhotoEstimate<AutoMovieRecoveryHumanPhotoField> = estimate(measurement, "stature");
    assert.ok(stature.type === "measured");
    assert.ok(nclose(stature.value, 1750, 1e-6));
    assert.deepEqual(
      stature.readings.map((reading: IAutoMovieRecoveryPhotoEstimate.IReading): number => reading.view),
      [0],
    );
    // Front 1100 mm at 1 mm/px and side 560 px at 2 mm/px average to 1110.
    const waist: IAutoMovieRecoveryPhotoEstimate<AutoMovieRecoveryHumanPhotoField> = estimate(measurement, "waistHeight");
    assert.ok(waist.type === "measured");
    assert.ok(nclose(waist.value, 1110, 1e-6));
    assert.ok(nclose(waist.readings[0]!.residual, -10, 1e-6));
    assert.ok(nclose(waist.readings[1]!.residual, 10, 1e-6));
    assert.equal(waist.readings[1]!.source, "corrected");
    assert.ok(nclose(anatomy.chestDepth!, 240, 1e-6));
    assert.ok(nclose(anatomy.hipBreadth!, 350, 1e-6));
    // Crotch 850 mm less outer ankle point 70 mm; the ankle level was corrected.
    const inseam: IAutoMovieRecoveryPhotoEstimate<AutoMovieRecoveryHumanPhotoField> = estimate(measurement, "inseam");
    assert.ok(inseam.type === "measured");
    assert.ok(nclose(inseam.value, 780, 1e-6));
    assert.equal(inseam.readings[0]!.source, "corrected");
    assert.deepEqual(estimate(measurement, "bideltoidBreadth"), {
      type: "unresolved", field: "bideltoidBreadth", reason: "unobserved",
    });
    const girths: (keyof IAutoMovieHumanBodyAnatomy)[] = [
      "sex", "chestCircumference", "waistCircumference", "hipCircumference",
    ];
    for (const field of girths)
      assert.ok(measurement.defaulted.includes(field), field);
    for (const field of Object.keys(anatomy) as (keyof IAutoMovieHumanBodyAnatomy)[])
      assert.ok(!measurement.defaulted.includes(field), field);
  });

  test("keeps a referenced photo's scale and checks it against a supplied stature", (): void => {
    const measurement: IAutoMovieRecoveryHumanPhotoMeasurement = measure({
      stature: 1760,
      views: [front(), side()],
    });
    const stature: IAutoMovieRecoveryPhotoEstimate<AutoMovieRecoveryHumanPhotoField> = estimate(measurement, "stature");
    assert.ok(stature.type === "supplied");
    assert.equal(stature.value, 1760);
    assert.ok(nclose(stature.readings[0]!.residual, -10, 1e-6));
    const anatomy: IAutoMovieHumanBodyAnatomy = measurement.anatomy;
    assert.ok(nclose(anatomy.hipBreadth!, 350, 1e-6));
    assert.ok(nclose(anatomy.chestDepth!, (120 * 1760) / 875, 1e-6));
  });

  test("gives only stature ratios without any scale", (): void => {
    const unreferenced: IAutoMovieRecoveryPhotoView = front();
    delete unreferenced.reference;
    const measurement: IAutoMovieRecoveryHumanPhotoMeasurement = measure({
      views: [unreferenced, side()],
    });
    assert.deepEqual(measurement.anatomy, {});
    assert.deepEqual(estimate(measurement, "stature"), {
      type: "unresolved", field: "stature", reason: "unscaled",
    });
    const waist: IAutoMovieRecoveryPhotoEstimate<AutoMovieRecoveryHumanPhotoField> = estimate(measurement, "waistHeight");
    assert.ok(waist.type === "relative" && waist.ratios.every(({ to }): boolean => to === "stature"));
    assert.ok(nclose(waist.ratios[0]!.ratio, 1100 / 1750, 1e-6));
    assert.ok(nclose(waist.ratios[1]!.ratio, 560 / 875, 1e-6));
    assert.equal(waist.ratios[0]!.source, "detected");
    assert.equal(waist.ratios[1]!.source, "corrected");
    const hip: IAutoMovieRecoveryPhotoEstimate<AutoMovieRecoveryHumanPhotoField> = estimate(measurement, "hipBreadth");
    assert.ok(hip.type === "relative");
    assert.ok(nclose(hip.ratios[0]!.ratio, 0.2, 1e-6));
  });

  test("reports missing photos and levels as unresolved", (): void => {
    const empty: IAutoMovieRecoveryHumanPhotoMeasurement = measure({ views: [] });
    assert.deepEqual(empty.anatomy, {});
    for (const entry of empty.fields)
      assert.deepEqual(entry, { type: "unresolved", field: entry.field, reason: "unobserved" });

    const supplied: IAutoMovieRecoveryHumanPhotoMeasurement = measure({ stature: 1700, views: [] });
    assert.deepEqual(supplied.anatomy, { stature: 1700 });
    assert.deepEqual(estimate(supplied, "stature"), {
      type: "supplied", field: "stature", value: 1700, readings: [],
    });

    // Without a floor no height is marked; without a vertex no width is scaled.
    const floorless: IAutoMovieRecoveryPhotoView = side();
    floorless.levels.shift();
    const partial: IAutoMovieRecoveryHumanPhotoMeasurement = measure({
      stature: 1700,
      views: [floorless],
    });
    assert.deepEqual(partial.anatomy, { stature: 1700 });
    assert.deepEqual(estimate(partial, "waistHeight"), {
      type: "unresolved", field: "waistHeight", reason: "unobserved",
    });
    assert.deepEqual(estimate(partial, "chestDepth"), {
      type: "unresolved", field: "chestDepth", reason: "unscaled",
    });
  });

  test("measures the rest of a photo with unusable marks", (): void => {
    const marred: IAutoMovieRecoveryPhotoView = front();
    marred.levels.push({ landmark: "stature", y: 400, source: "detected" });
    marred.widths.push(
      { field: "chestBreadth", left: 0, right: 900, source: "detected" },
      { field: "bideltoidBreadth", left: 1200, right: 800, source: "detected" },
    );
    const result = AutoMovieRecoveryHumanPhoto.measure({ views: [marred, side()] });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path }): string => path), [
      "$input.views[0].levels[6].landmark",
      "$input.views[0].widths[2].field",
      "$input.views[0].widths[3].right",
    ]);
    assert.deepEqual(result.value, measure({ views: [front(), side()] }));
  });

  test("names contradictory photos in input order", (): void => {
    const repeated: IAutoMovieRecoveryPhotoView = front();
    // A second vertex blocks the vertex check that the acromion above it would fail.
    repeated.levels = [
      { landmark: "stature", y: 250, source: "detected" },
      { landmark: "stature", y: 260, source: "corrected" },
      { landmark: "acromialHeight", y: 100, source: "detected" },
      { landmark: "floor", y: 2000, source: "detected" },
    ];
    repeated.widths = [{ field: "hipBreadth", left: 900, right: 900, source: "detected" }];
    const inverted: IAutoMovieRecoveryPhotoView = side();
    inverted.levels = [
      { landmark: "floor", y: 1000, source: "detected" },
      { landmark: "waistHeight", y: 1000, source: "detected" },
      { landmark: "crotch", y: 900, source: "detected" },
      { landmark: "malleolus", y: 800, source: "detected" },
    ];
    const raised: IAutoMovieRecoveryPhotoView = front();
    raised.levels = [
      { landmark: "stature", y: 250, source: "detected" },
      { landmark: "acromialHeight", y: 200, source: "detected" },
    ];
    assert.deepEqual(paths({ views: [repeated, inverted, raised] }), [
      "$input.views[0].levels[1].landmark",
      "$input.views[0].widths[0].right",
      "$input.views[1].levels[1].y",
      "$input.views[1].levels[2].y",
      "$input.views[2].levels[1].y",
    ]);
  });

  test("names nonpositive reference lengths and stature in input order", (): void => {
    const broken: IAutoMovieRecoveryPhotoView = front();
    broken.reference = { length: 0, pixels: -5 };
    broken.levels = [
      { landmark: "floor", y: 2000, source: "detected" },
      { landmark: "stature", y: 250, source: "detected" },
      { landmark: "acromialHeight", y: 5000, source: "detected" },
      { landmark: "crotch", y: 1930, source: "detected" },
      { landmark: "malleolus", y: 1930, source: "detected" },
    ];
    broken.widths = [{ field: "chestBreadth", left: 10, right: 10, source: "detected" }];
    assert.deepEqual(paths({ stature: 0, views: [broken] }), [
      "$input.stature",
      "$input.views[0].reference.length",
      "$input.views[0].reference.pixels",
      "$input.views[0].levels[2].y",
      "$input.views[0].levels[3].y",
      "$input.views[0].widths[0].right",
    ]);
  });

  test("names scales and readings the arithmetic cannot represent", (): void => {
    // 1e308 - (-1e308) overflows the vertex-to-floor span; 1e-300 / 1e300
    // underflows the side reference's scale to zero.
    const tall: IAutoMovieRecoveryPhotoView = front();
    tall.levels = [
      { landmark: "floor", y: 1e308, source: "detected" },
      { landmark: "stature", y: -1e308, source: "detected" },
    ];
    const tiny: IAutoMovieRecoveryPhotoView = side();
    tiny.reference = { length: 1e-300, pixels: 1e300 };
    assert.deepEqual(paths({ views: [tall, tiny] }), [
      "$input.views[0].levels[1].y",
      "$input.views[1].reference",
    ]);
    // A representable 1e308 mm per px overflows the 350 px hip reading.
    assert.deepEqual(
      paths({
        views: [{
          type: "front",
          reference: { length: 1e300, pixels: 1e-8 },
          levels: [],
          widths: [{ field: "hipBreadth", left: 800, right: 1150, source: "detected" }],
        }],
      }),
      ["$input.views[0].widths[0].right"],
    );
  });
  test("Solve coupled photo fields once per applicable scale revision", (): void => {
    const solveCounts: number[] = [];
    const indexOfCounts: number[] = [];
    const scaleRetryCounts: number[] = [];

    for (const fieldCount of [4, 8]) {
      // Build a coupled family with `fieldCount` fields and `fieldCount` linearly independent oblique rows.
      const fieldNames: string[] = Array.from({ length: fieldCount }, (_, i) => `f${i}`);
      const trueValues: number[] = Array.from({ length: fieldCount }, (_, i) => 100 + 15 * i);
      const family: IPhotoFamily = {
        name: "coupled",
        power: 1,
        axes: Array.from({ length: fieldCount }, () => [1, 0, 0] as const),
        fields: fieldNames,
        ends: null,
        section: null,
      };
      // Strictly diagonally dominant invertible coupling matrix.
      const rows: IPhotoRow[] = fieldNames.map((name, r): IPhotoRow => {
        const coefficients: number[] = fieldNames.map((_, c) =>
          c === r ? 1 : c === (r + 1) % fieldCount ? 0.25 : 0,
        );
        const length: number = coefficients.reduce(
          (sum, coef, c) => sum + coef * trueValues[c]!,
          0,
        );
        return {
          family,
          field: name,
          coefficients,
          axis: null,
          pixels: length,
          limit: null,
          source: "detected",
          path: `$input.views[0].widths[${r}]`,
          ends: new Map(),
          y: null,
          right: [1, 0, 0],
        };
      });

      // Count coefficient reads while solving all F fields via scalePhotoViews.
      let coefReads: number = 0;
      const watchedRows: IPhotoRow[] = rows.map((row) => ({
        ...row,
        coefficients: new Proxy(row.coefficients, {
          get(target, prop, receiver) {
            if (typeof prop === "string" && /^\d+$/u.test(prop)) ++coefReads;
            return Reflect.get(target, prop, receiver);
          },
        }),
      }));

      const view0: IPhotoPreparedView = {
        rows: watchedRows,
        levels: new Map(),
        reference: { length: 100, pixels: 100 },
        down: [0, 1, 0],
      };
      const errors: IAutoMovieRecoveryError.IAdmission[] = [];
      const scaled = scalePhotoViews([view0], { scales: [] }, {}, errors);
      assert.equal(errors.length, 0);

      // Query every coupled field on the same scale revision.
      for (let i: number = 0; i < fieldCount; ++i) {
        const sol = scaled.solve(fieldNames[i]!);
        assert.ok(sol !== null && typeof sol !== "string", `field ${i}`);
        assert.ok(nclose(sol.value, trueValues[i]!, 1e-6), `field ${i}: ${sol.value} vs ${trueValues[i]}`);
      }
      // Uncached code re-reads the F x F matrix F times (F^3 reads); cached family solves once (O(F^2)).
      // Each row reads coefficients once for design + once for shown filter per field (<= 2 * F * F + F * F).
      solveCounts.push(coefReads);
      assert.ok(
        coefReads <= 3 * fieldCount * fieldCount,
        `expected <= ${3 * fieldCount * fieldCount} coupled coef reads for F=${fieldCount}, got ${coefReads}`,
      );

      // MC3: solvePhotoMeasure must not call rows.indexOf and handles two equal row objects in O(N) reads.
      const scaledRows = rows.map((row, idx) => ({
        row,
        view: 0,
        length: row.pixels,
        corrected: idx === 0,
      }));
      const duplicateRow = scaledRows[0]!;
      const withDup = [duplicateRow, ...scaledRows];
      let indexOfReads: number = 0;
      let rowElementReads: number = 0;
      const watchedDup = new Proxy(withDup, {
        get(target, prop, receiver) {
          if (prop === "indexOf") ++indexOfReads;
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++rowElementReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const solved = solvePhotoMeasure(watchedDup, 0);
      assert.ok(solved !== null && typeof solved !== "string");
      assert.ok(nclose(solved.value, trueValues[0]!, 1e-6));
      assert.equal(indexOfReads, 0, `expected 0 rows.indexOf accesses, got ${indexOfReads}`);
      assert.ok(
        rowElementReads <= 4 * withDup.length,
        `expected O(N) row reads (<= ${4 * withDup.length}), got ${rowElementReads}`,
      );
      indexOfCounts.push(indexOfReads);

      // MC2: Chain of unrelated scale rounds must not retry untouched families every round,
      // while preserving preferred field priority in `order`.
      const chainCount: number = fieldCount;
      const chainFamilies: IPhotoFamily[] = Array.from({ length: chainCount }, (_, i) => ({
        name: `chain-${i}`,
        power: 1,
        axes: [[1, 0, 0] as const],
        fields: [`c${i}`],
        ends: null,
        section: null,
      }));
      const untouchedFamily: IPhotoFamily = {
        name: "untouched",
        power: 1,
        axes: [[1, 0, 0] as const],
        fields: ["u0", "u1"],
        ends: null,
        section: null,
      };
      let untouchedReads: number = 0;
      const untouchedRow: IPhotoRow = {
        family: untouchedFamily,
        field: "u0",
        coefficients: new Proxy([1, 1], {
          get(target, prop, receiver) {
            if (typeof prop === "string" && /^\d+$/u.test(prop)) ++untouchedReads;
            return Reflect.get(target, prop, receiver);
          },
        }),
        axis: null,
        pixels: 200,
        limit: null,
        source: "detected",
        path: "$input.views[0].widths[untouched]",
        ends: new Map(),
        y: null,
        right: [1, 0, 0],
      };
      const chainViews: IPhotoPreparedView[] = Array.from({ length: chainCount }, (_, v) => {
        const viewRows: IPhotoRow[] = [];
        if (v === 0) viewRows.push(untouchedRow);
        // View v links via c_{v-1} (for v>0) and exposes c_v to scale view v+1.
        if (v > 0) {
          viewRows.push({
            family: chainFamilies[v - 1]!,
            field: `c${v - 1}`,
            coefficients: [1],
            axis: 0,
            pixels: 100,
            limit: null,
            source: "detected",
            path: `$input.views[${v}].widths[prev]`,
            ends: new Map(),
            y: null,
            right: [1, 0, 0],
          });
        }
        viewRows.push({
          family: chainFamilies[v]!,
          field: `c${v}`,
          coefficients: [1],
          axis: 0,
          pixels: 100,
          limit: null,
          source: "detected",
          path: `$input.views[${v}].widths[own]`,
          ends: new Map(),
          y: null,
          right: [1, 0, 0],
        });
        return {
          rows: viewRows,
          levels: new Map(),
          reference: v === 0 ? { length: 100, pixels: 100 } : null,
          down: [0, 1, 0],
        };
      });
      const chainOrder: string[] = ["u0", "u1", ...Array.from({ length: chainCount }, (_, i) => `c${i}`)];
      const chainErrors: IAutoMovieRecoveryError.IAdmission[] = [];
      const chainScaled = scalePhotoViews(chainViews, { scales: chainOrder }, {}, chainErrors);
      assert.equal(chainErrors.length, 0);
      assert.ok(chainScaled.scales.every((s) => s !== null));
      // Untouched underdetermined family is evaluated once on initial revision, NOT retried on every chain round.
      scaleRetryCounts.push(untouchedReads);
      assert.equal(chainScaled.solve("u0"), "undetermined");
      assert.equal(chainScaled.solve("u1"), "undetermined");
    }

    assert.deepEqual(indexOfCounts, [0, 0]);
    // Untouched family work stays O(1) independent of number of unrelated scaling rounds (4 vs 8).
    assert.equal(scaleRetryCounts[0], scaleRetryCounts[1], `expected constant retries, got ${scaleRetryCounts}`);

    // Public consumer round-trip: edit and undo match fresh measurement identically.
    const baseInput: IAutoMovieRecoveryHumanPhotoInput = { views: [front(), side()] };
    const baselineMeasure = measure(baseInput);
    const editedView = side();
    editedView.widths = [{ field: "chestDepth", left: 400, right: 540, source: "detected" }];
    const editedMeasure = measure({ views: [front(), editedView] });
    assert.notEqual(editedMeasure.anatomy.chestDepth, baselineMeasure.anatomy.chestDepth);
    const undoneMeasure = measure(baseInput);
    assert.deepEqual(undoneMeasure, baselineMeasure);
    assert.ok(measurePhotoSubject !== undefined);
  });
});

function paths(input: IAutoMovieRecoveryHumanPhotoInput): string[] {
  const result: IAutoMovieResult<
    IAutoMovieRecoveryHumanPhotoMeasurement,
    IAutoMovieRecoveryError.IAdmission
  > = AutoMovieRecoveryHumanPhoto.measure(input);
  assert.ok(!result.success);
  // No number of a finding reaches the measures.
  for (const value of Object.values(result.value.anatomy))
    assert.ok(typeof value !== "number" || (value > 0 && value < Infinity));
  return result.errors.map(
    (error: IAutoMovieRecoveryError.IAdmission): string => error.path,
  );
}
