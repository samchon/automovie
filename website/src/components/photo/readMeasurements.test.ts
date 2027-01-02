import * as human from "@automovie/human";
import type { IAutoMovieErrorBase, IAutoMovieRecoveryHumanPhotoMeasurement } from "@automovie/interface";
import {
  AutoMovieRecoveryHumanPhoto,
  AutoMovieRecoveryPhoto,
  compareMarks,
} from "@automovie/recovery";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PHOTO_PEOPLE } from "./PHOTO_PEOPLE";
import { column, place } from "./photoMarks";
import type { IMarks, IPhotoSheet, Orientation } from "./photoMarks";
import { readMeasurements } from "./readMeasurements";
import { resolvePhotoParameters } from "./resolvePhotoParameters";
import type { IHead, IPreview } from "./resolvePhotoParameters";

function sheet(type: Orientation, marks: IMarks): IPhotoSheet {
  return { id: type === "front" ? 1 : 2, file: new File([], "local.jpg"), type, marks };
}

/** What is told of a document, whether or not a part of it is usable. */
function told(result: IPreview | string): string {
  return typeof result === "string" ? result : result.problem ?? "";
}

test("every Human hair swatch maps back to the same author color", async () => {
  const { AutoMovieHumanHairColor } = await import("@automovie/human");
  const { matchPhotoHair } = await import("./photoHairPalette");
  for (const [color, hex] of Object.entries(AutoMovieHumanHairColor.SWATCHES)) {
    const rgb = Number.parseInt(hex.slice(1), 16);
    const sample = new Uint8ClampedArray([rgb >>> 16, (rgb >>> 8) & 255, rgb & 255, 255]);
    assert.equal(matchPhotoHair(sample)?.color, color);
  }
});

test("face and hair edits survive Human admission and JSON reload with and without survey predictions", async () => {
  const source = PHOTO_PEOPLE.f1;
  const head = { ...source.head, face: { ...source.head.face, intercanthalWidth: 32 } };
  const baseline = { head, sex: source.body.anatomy.sex };
  const appearance = source.appearance!;
  const edited = { ...appearance, hair: { ...appearance.hair, color: "auburn" as const } };
  const result = await readMeasurements([sheet("front", front)], 1600);
  assert.ok("measurement" in result);
  for (const input of [
    { baseline, appearance: edited },
    { baseline, appearance: edited, measurement: result.measurement,
      prior: { type: "mass" as const, ageYears: 30, massKg: 64 } },
  ]) {
    const resolved = await resolvePhotoParameters(input);
    if (typeof resolved === "string") assert.fail(resolved);
    assert.equal(!!resolved.estimate, !!input.prior);
    const neutral = await resolvePhotoParameters(resolved.author.identity);
    if (typeof neutral === "string") assert.fail(neutral);
    assert.equal(neutral.author.identity, resolved.author.identity);
    assert.deepEqual(neutral.parameters, resolved.author.parameters);
    assert.equal(neutral.estimate, undefined);
    assert.equal(neutral.parameters.appearance?.hair.color, "auburn");
    assert.doesNotMatch(neutral.author.identity, /local\.jpg|silhouette|faceFindings|readings/);
    const portrait = await AutoMovieRecoveryPhoto.AutoMovieRecoveryHumanPhoto.portraitEvidence(resolved.author, {
      head,
      pose: null,
      conditions: { lips: null },
      scale: { type: "measured", mmPerPixel: 0.5 },
      estimates: [{ field: "face.intercanthalWidth", value: 32, foreshortening: 1, learned: true }],
      omissions: [{ field: "face.mouth.upperVermilionHeight", reason: "depth" }],
    });
    assert.ok(portrait);
    assert.doesNotMatch(neutral.author.identity, /automovie-photo-fit|corrected|mmPerPixel/);
    assert.deepEqual(await AutoMovieRecoveryPhoto.AutoMovieRecoveryHumanPhoto.portraitEvidence(neutral.author, portrait.document), portrait);
    const change = await resolvePhotoParameters(JSON.stringify({
      ...neutral.parameters, head: { ...head, face: { ...head.face, intercanthalWidth: 33 } },
    }));
    if (typeof change === "string") assert.fail(change);
    assert.equal(await AutoMovieRecoveryPhoto.AutoMovieRecoveryHumanPhoto.portraitEvidence(change.author, portrait.document), null);
    const retained = await AutoMovieRecoveryPhoto.AutoMovieRecoveryHumanPhoto.portraitEvidence(change.author, portrait.document, neutral.author);
    assert.ok(retained);
    assert.deepEqual(retained.fields, [{ field: "face.mouth.upperVermilionHeight", source: "depth", dependsOn: [] }]);
    assert.deepEqual(await AutoMovieRecoveryPhoto.AutoMovieRecoveryHumanPhoto.portraitEvidence(change.author, retained.document), retained);
    if (resolved.estimate) {
      const replay = await resolvePhotoParameters(neutral.author.identity, resolved.estimate.identity);
      if (typeof replay === "string") assert.fail(replay);
      assert.deepEqual(replay.parameters, resolved.parameters);
      assert.equal(replay.estimate?.identity, resolved.estimate.identity);
      for (const prediction of resolved.estimate.inferred)
        assert.ok(!Object.hasOwn(neutral.parameters.body.anatomy, prediction.key));
    }
    const saved = await resolvePhotoParameters(JSON.stringify(resolved.parameters));
    if (typeof saved === "string") assert.fail(saved);
    assert.equal(saved.parameters.appearance?.hair.color, "auburn");
    assert.equal(saved.parameters.head.face.intercanthalWidth, 32);
    assert.deepEqual(saved.parameters.appearance?.browPair, appearance.browPair);
  }
});

// A 1.60 m standing subject photographed at 1 and 2 mm per pixel.
const front: IMarks = {
  levels: { stature: 100, floor: 1700, waistHeight: 700, crotch: 900, malleolus: 1600 },
  spans: {},
};
const side: IMarks = {
  levels: { stature: 40, floor: 840 },
  spans: { chestDepth: { left: 40, right: 140, y: 210 } },
};

test("pixel centres, corrected spans and a partially hidden row survive independent scaling", async () => {
  const left: IMarks = place(front, "chestBreadth", column(100.5 / 512, 512), 390);
  const complete: IMarks = place(left, "chestBreadth", 380, 400);
  const hidden: IMarks = place(complete, "chestBreadth", 105, 400);
  const measured = await readMeasurements([sheet("front", complete), sheet("side", side)], 1600);
  assert.ok("measurement" in measured);
  const { anatomy } = measured.measurement;
  assert.ok(Math.abs(anatomy.chestBreadth! - 280) < 1e-9);
  assert.ok(Math.abs(anatomy.chestDepth! - 200) < 1e-9);
  assert.ok(Math.abs(anatomy.inseam! - 700) < 1e-9);
  assert.equal(anatomy.chestCircumference, undefined);
  const partial = await readMeasurements([sheet("front", hidden)], 1600);
  assert.ok("measurement" in partial);
  assert.equal(partial.measurement.anatomy.chestBreadth, undefined);
  assert.equal(partial.measurement.anatomy.chestDepth, undefined);
});

test("an unscaled view reports relative dimensions until another view supplies a reference", async () => {
  const unscaled = await readMeasurements([sheet("side", side)]);
  assert.ok("measurement" in unscaled);
  assert.equal(unscaled.measurement.anatomy.stature, undefined);
  const depth = unscaled.measurement.fields.find((f) => f.field === "chestDepth");
  assert.ok(depth?.type === "relative");
  assert.ok(Math.abs(depth.ratios[0]!.ratio - 0.125) < 1e-12);
  const { head, body } = PHOTO_PEOPLE.f1;
  const expected = await resolvePhotoParameters({
    measurement: unscaled.measurement, baseline: { head, sex: body.anatomy.sex },
  });
  if (typeof expected === "string") assert.fail(expected);
  // The body keeps the proportion at a height that is told to be an estimate.
  assert.deepEqual(expected.assumed?.fields, ["chestDepth"]);
  assert.ok(Math.abs(expected.measures.chestDepth / expected.assumed!.stature - 0.125) < 1e-9);
  assert.equal(expected.author.parameters.body.anatomy.stature, undefined);
  const scaled = await readMeasurements([
    sheet("front", { ...front, length: 300, pixels: 300 }), sheet("side", side),
  ]);
  assert.ok("measurement" in scaled);
  assert.ok(Math.abs(scaled.measurement.anatomy.chestDepth! - 200) < 1e-9);
});

test("an incomplete reference and reversed edges name their photo beside the measurement of the others", async () => {
  for (const marks of [
    { ...side, pixels: 25 },
    { ...side, pixels: 0, length: 50 },
    { ...side, spans: { chestDepth: { y: 320, left: 30, right: 10 } } },
  ]) {
    const result = await readMeasurements([sheet("front", front), sheet("side", marks)], 1600);
    assert.ok("measurement" in result);
    assert.match(result.problem ?? "", /Photo 2/);
    // The front photo measures the waist at 1000 mm by itself.
    assert.ok(Math.abs(result.measurement.anatomy.waistHeight! - 1000) < 1e-9);
  }
});

function messages(findings: readonly IAutoMovieErrorBase[]): string {
  return findings.map(({ severity, path, reason, fix }) => `${severity} ${path}: ${reason} ${fix}`).join("\n");
}

test("both Recovery entries and the Website keep partial Human findings when relative marks repair a field", async () => {
  const { head, body } = PHOTO_PEOPLE.f1;
  const sex = body.anatomy.sex;
  const baseline = { sex, head: { ...head, nasalBridgeLength: -1 } };
  const prior = { type: "mass", ageYears: 0, massKg: 64 } as const;
  const { measurement } = await readMeasurements([
    sheet("front", { levels: { stature: 100, floor: 1700, waistHeight: 700 }, spans: {} }),
    ...[75, 125].map((width, i) => ({
      ...sheet("side", { ...side, spans: { chestDepth: { left: 40, right: 40 + width, y: 210 } } }), id: i + 2,
    })),
  ]);
  const depth = measurement.fields.find(({ field }) => field === "chestDepth");
  assert.ok(depth?.type === "relative");
  assert.deepEqual(depth.ratios.map(({ ratio }) => ratio), [75 / 800, 125 / 800]);
  // A rejected absolute depth and a usable relative reading coexist in the edited input.
  const edited = { ...measurement, anatomy: { chestDepth: 0 } };
  const unscaled = human.AutoMovieHumanParameters.resolve({
    body: { anatomy: { sex, chestDepth: 0 } }, head: baseline.head,
  }, prior);
  assert.ok(!unscaled.success && unscaled.value);
  assert.deepEqual(unscaled.errors.map(({ path }) => path), ["$.body.anatomy.chestDepth", "$.head.nasalBridgeLength"]);
  assert.equal(unscaled.warnings?.filter(({ path }) => path === "$.prior.ageYears").length, 1);
  const stature = unscaled.value.measures.stature;
  // Mean side depth is 100/800 of stature. The front gives a waist height of 1000/1600.
  const scaled = human.AutoMovieHumanParameters.resolve({
    body: { anatomy: { sex, stature, chestDepth: stature / 8, waistHeight: stature * 5 / 8 } }, head: baseline.head,
  }, prior);
  assert.ok(!scaled.success && scaled.value);
  assert.deepEqual(scaled.errors.map(({ path }) => path), ["$.head.nasalBridgeLength"]);
  const expected = {
    ...unscaled.value, parameters: scaled.value.parameters, measures: scaled.value.measures,
    assumed: { stature, fields: ["chestDepth", "waistHeight"] },
  };
  const problem = messages([...(scaled.warnings ?? []), ...unscaled.errors]);
  const original = structuredClone(edited);
  const fields = [...edited.fields].reverse().map((field) => field.type === "relative"
    ? { ...field, ratios: [...field.ratios].reverse() } : field);
  for (const input of [edited, { ...edited, fields }]) {
    const proposal = { baseline, measurement: input, prior };
    for (const entry of [AutoMovieRecoveryPhoto.AutoMovieRecoveryHumanPhoto, AutoMovieRecoveryHumanPhoto]) {
      const result = entry.resolve<human.AutoMovieHumanParameters.IBodyEstimate>(proposal, human);
      assert.ok(!result.success);
      assert.deepEqual(result.value, expected);
      assert.deepEqual(result.errors, unscaled.errors);
      assert.deepEqual(result.warnings, scaled.warnings);
    }
    const preview = await resolvePhotoParameters(proposal);
    assert.deepEqual(preview, { ...expected, problem });
  }
  assert.deepEqual(edited, original);
  assert.equal(expected.author.parameters.body.anatomy.chestDepth, undefined);
  assert.equal(expected.author.parameters.body.anatomy.stature, undefined);
});

test("Website preserves Human body, prior and head order across reordered proposals and unavailable documents", async () => {
  const { head, body } = PHOTO_PEOPLE.f1;
  const { measurement } = await readMeasurements([sheet("side", side)], 1600);
  const baseline = { sex: body.anatomy.sex, head: { ...head, nasalBridgeLength: -1 } };
  const prior = { type: "mass", ageYears: 30, massKg: 0 } as const;
  const anatomy = { stature: 1600, chestDepth: 200, waistBreadth: 0 };
  const parameters = { body: { anatomy: { sex: baseline.sex, ...anatomy } }, head: baseline.head };
  const direct = human.AutoMovieHumanParameters.resolve(parameters, prior);
  assert.ok(!direct.success && direct.value);
  assert.deepEqual(direct.errors.map(({ path }) => path), [
    "$.body.anatomy.waistBreadth", "$.prior.massKg", "$.head.nasalBridgeLength",
  ]);
  assert.equal(direct.value.estimate.prior, null);
  assert.deepEqual(direct.value.estimate.inferred, []);
  assert.equal(direct.value.author.parameters.body.anatomy.chestDepth, 200);
  const expected = { ...direct.value, problem: messages([...(direct.warnings ?? []), ...direct.errors]) };
  const first = await resolvePhotoParameters({ baseline, prior, measurement: { ...measurement, anatomy } });
  assert.deepEqual(first, expected);

  const admitted = human.AutoMovieHumanParameters.admit(parameters);
  assert.ok(!admitted.success && admitted.value);
  const author = admitted.value;
  const repaired = {
    author, parameters: author.parameters, measures: human.AutoMovieHumanBodyAnatomy.resolve(author.parameters),
    problem: messages(admitted.errors),
  };
  assert.deepEqual(await resolvePhotoParameters({ baseline, measurement: { ...measurement, anatomy } }), repaired);
  for (const document of [JSON.stringify(parameters), JSON.stringify({ head: baseline.head, body: parameters.body })])
    assert.deepEqual(await resolvePhotoParameters(document), repaired);
  const valid = await resolvePhotoParameters(author.identity);
  if (typeof valid === "string") assert.fail(valid);
  assert.equal(valid.problem, undefined);
  assert.deepEqual(valid.author, author);
  for (const document of ["{private-photo", "null"]) {
    const decoded = human.AutoMovieHumanParameters.decode(document, "auto");
    assert.ok(!decoded.success && decoded.value === null);
    const unavailable = await resolvePhotoParameters(document);
    assert.equal(unavailable, messages(decoded.errors));
    assert.doesNotMatch(unavailable, /private-photo/);
  }
  const reversed = { waistBreadth: 0, chestDepth: 200, stature: 1600 };
  assert.deepEqual(await resolvePhotoParameters({ prior, measurement: { ...measurement, anatomy: reversed }, baseline }), first);
});

test("photo preview keeps a survey warning once on resolution and replay", async () => {
  const { head, body } = PHOTO_PEOPLE.f1;
  const result = await resolvePhotoParameters({
    baseline: { head, sex: body.anatomy.sex },
    prior: { type: "mass", ageYears: 0, massKg: 64 },
  });
  if (typeof result === "string") assert.fail(result);
  assert.ok(result.estimate);
  const replay = await resolvePhotoParameters(result.author.identity, result.estimate.identity);
  if (typeof replay === "string") assert.fail(replay);
  assert.equal(replay.author.identity, result.author.identity);
  for (const preview of [result, replay])
    assert.equal(preview.problem?.match(/warning \$\.prior\.ageYears:/gu)?.length, 1);
  const other = human.AutoMovieHumanParameters.admit({ head, body: { anatomy: { stature: 1600 } } });
  assert.ok(other.success);
  const stale = human.AutoMovieHumanParameters.replay(other.value.identity, result.estimate.identity);
  assert.ok(!stale.success && stale.value === null);
  assert.deepEqual(stale.warnings?.map(({ path }) => path), ["$.prior.ageYears"]);
  assert.deepEqual(stale.errors.map(({ path }) => path), ["$.observed"]);
  assert.equal(await resolvePhotoParameters(other.value.identity, result.estimate.identity),
    messages([...(stale.warnings ?? []), ...stale.errors]));
  assert.deepEqual(await resolvePhotoParameters(result.author.identity, result.estimate.identity), replay);
});

test("compact conversion keeps photo heights and round-trips the edited Human document", async () => {
  const measured = await readMeasurements([sheet("front", front), sheet("side", side)], 1600);
  assert.ok("measurement" in measured);
  const measurement: IAutoMovieRecoveryHumanPhotoMeasurement = measured.measurement;
  const { head, body } = PHOTO_PEOPLE.f1;
  const baseline: IHead = { id: "f1", head, sex: body.anatomy.sex };
  const basic = await resolvePhotoParameters({ measurement, baseline });
  if (typeof basic === "string") assert.fail(basic);
  assert.equal(basic.parameters.body.anatomy.neckCircumference, undefined);
  const result = await resolvePhotoParameters({
    measurement, baseline, prior: { type: "mass", ageYears: 30, massKg: 64 },
  });
  if (typeof result === "string") assert.fail(result);
  assert.ok(Math.abs(result.estimate!.observed.waistHeight! - 1000) < 1e-9);
  assert.ok(result.estimate!.inferred.length > 0);
  const restored = await resolvePhotoParameters(JSON.stringify(result.parameters));
  if (typeof restored === "string") assert.fail(restored);
  assert.ok(Math.abs(restored.measures.waistHeight - 1000) < 1e-9);
  assert.ok(Math.abs(restored.measures.neckCircumference - result.measures.neckCircumference) < 1e-9);
  const edited = await resolvePhotoParameters(JSON.stringify({
    head, body: { anatomy: { ...result.parameters.body.anatomy, waistHeight: 980 } },
  }));
  if (typeof edited === "string") assert.fail(edited);
  assert.ok(Math.abs(edited.measures.waistHeight - 980) < 1e-9);
  const stale = await resolvePhotoParameters(edited.author.identity, result.estimate!.identity);
  assert.equal(typeof stale, "string", "Different body measurements cannot reuse the same survey evidence.");
  const version = JSON.parse(result.author.identity);
  ++version.schema;
  assert.notEqual(told(await resolvePhotoParameters(JSON.stringify(version))), "");
  const comparison = compareMarks([sheet("front", front), sheet("side", side)],
    edited.measures, measurement.anatomy.stature);
  assert.ok(comparison.success);
  const height = comparison.value.find((row) => row.field === "waistHeight");
  const depth = comparison.value.find((row) => row.field === "chestDepth");
  // The edit lowers the waist by 20 px in front. It leaves the side span unchanged.
  assert.ok(height && Math.abs(height.residual + 20) < 1e-9 && Math.abs(height.minimumShift - 10) < 1e-9);
  assert.ok(depth && Math.abs(depth.residual) < 1e-9);
  assert.notEqual(told(await resolvePhotoParameters('{"body":{}}')), "");
});
