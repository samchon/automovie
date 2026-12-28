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
