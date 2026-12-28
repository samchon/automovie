import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createPhotoFace } from "../../internal/test/createPhotoFace";
import { createPhotoHead as baseline } from "../../internal/test/createPhotoHead";
import { FACE_SPANS } from "../../internal/photo-runtime/face-fit/FACE_SPANS";
import type { IFaceModel } from "../../internal/photo-runtime/face-fit/faceModel";
import type { IPhotoFace } from "../runtime/structures/IPhotoFace";
import type { IPhotoFaceFit } from "./IPhotoFaceFit";
import { fitPhotoFace } from "./fitPhotoFace";
import { MEDIAPIPE_FACE_SITES } from "../../internal/photo-runtime/face-fit/MEDIAPIPE_FACE_SITES";
import { AutoMovieRecoveryHumanPhoto as Photo } from "../AutoMovieRecoveryHumanPhoto";
import type { IPhotoPartOptions } from "../IPhotoPartOptions";

// The fixture's cheek chord is 14 cm, so an assumed 140 mm face width reads 10 mm per canonical centimetre.
// Canonical eye corners 33, 133, 263 and 362 put the eye centres 6.302291 cm apart.
const INTEROCULAR: number = 6.302291;
// The canonical fissure from 133 to 33 projects to 2.589427 by 0.078746 cm.
const FISSURE: number = 10 * Math.hypot(2.589427, 0.078746);

function near(actual: number | undefined, expected: number, tolerance: number = 1e-9): void {
  assert.ok(actual !== undefined && nclose(actual, expected, tolerance), `${actual} is not ${expected}`);
}
function reasons(fit: IPhotoFaceFit): Record<string, string> {
  return Object.fromEntries(fit.omissions.map(({ field, reason }) => [field, reason]));
}
const FIELDS: string[] = [
  "faceWidth", "mandibularWidth", "face.intercanthalWidth",
  "face.eyePair.left.palpebralFissureLength", "face.eyePair.left.palpebralFissureHeight",
  "face.eyePair.right.palpebralFissureLength", "face.eyePair.right.palpebralFissureHeight",
  "face.nose.width", "face.mouth.width", "face.mouth.upperVermilionHeight", "face.mouth.lowerVermilionHeight",
];

test("a frontal portrait recovers its pose, mirrored widths, alare and laterality under roll and small turns", () => {
  const head: IAutoMovieHumanHeadIdentity = baseline();
  const fit: IPhotoFaceFit = fitPhotoFace(head, createPhotoFace({ yaw: 4, pitch: -3, roll: 20 }));
  near(fit.pose?.yaw, 4);
  near(fit.pose?.pitch, -3);
  near(fit.pose?.roll, 20);
  assert.equal(fit.scale?.type, "assumed");
  near(fit.head.faceWidth, 140);
  near(fit.head.mandibularWidth, 110);
  near(fit.head.face.intercanthalWidth, 2 * 18.56432);
  // Alare is the most lateral outline pair, 64 and 294, not the nostril base 98 and 327 at 28 mm.
  near(fit.head.face.nose.width, 36);
  near(fit.head.face.mouth.width, 50);
  near(fit.head.face.eyePair.left.palpebralFissureHeight, 7.5);
  near(fit.head.face.eyePair.right.palpebralFissureHeight, 6);
  near(fit.head.face.mouth.lowerVermilionHeight, 9);
  near(fit.head.face.mouth.upperVermilionHeight, head.face.mouth.upperVermilionHeight, 0);
  assert.deepEqual(fit.omissions, [{ field: "face.mouth.upperVermilionHeight", reason: "depth" }]);
  assert.deepEqual(fit.estimates.map((entry) => entry.field), FIELDS.filter((field) =>
    field !== "faceWidth" && field !== "face.mouth.upperVermilionHeight"));
  near(fit.conditions.lips ?? undefined, 0, 1e-12);
  const frontal: IPhotoFaceFit = fitPhotoFace(head, createPhotoFace());
  near(frontal.head.face.eyePair.left.palpebralFissureLength, FISSURE);
  near(frontal.head.face.eyePair.right.palpebralFissureLength, FISSURE);
});

test("a measured scale restores the frontal cheek chord of a turned face", () => {
  const fit: IPhotoFaceFit = fitPhotoFace(baseline(), createPhotoFace({ yaw: 4, pitch: -3, roll: 15 }), 1 / 3);
  assert.deepEqual(fit.scale, { type: "measured", mmPerPixel: 1 / 3 });
  // 14 cm at 30 pixels per centimetre and a third of a millimetre per pixel.
  near(fit.head.faceWidth, 140);
  near(fit.head.face.mouth.width, 50);
  assert.equal(fit.estimates[0]!.field, "faceWidth");
});

test("the frontal tolerance and lip contact are inclusive bounds and refused fields keep the baseline", () => {
  const head: IAutoMovieHumanHeadIdentity = baseline();
  assert.equal(fitPhotoFace(head, createPhotoFace({ yaw: -4.99, pitch: 4.99 })).estimates.length, 9);
  for (const turned of [{ yaw: 5.01 }, { pitch: -5.01 }]) {
    const fit: IPhotoFaceFit = fitPhotoFace(head, createPhotoFace(turned), 1 / 3);
    assert.deepEqual(fit.head, head);
    assert.equal(fit.estimates.length, 0);
    assert.deepEqual(reasons(fit), Object.fromEntries(FIELDS.map((field) =>
      [field, field === "face.mouth.upperVermilionHeight" ? "depth" : "view"])));
  }
  // The caller can bear a larger tilt. Mirrored pairs keep their full width.
  const wide: IPhotoFaceFit = fitPhotoFace(head, createPhotoFace({ yaw: 30 }), 1 / 3, undefined, { tiltDegrees: 35 });
  near(wide.head.faceWidth, 140);
  near(wide.head.face.mouth.width, 50);

  const touching: IPhotoFaceFit = fitPhotoFace(head, createPhotoFace({ lipGap: 0.051 * INTEROCULAR }));
  near(touching.conditions.lips ?? undefined, 0.051);
  assert.deepEqual(touching.omissions.map((entry) => entry.reason), ["depth"]);
  const parted: IPhotoFaceFit = fitPhotoFace(head, createPhotoFace({ lipGap: 0.053 * INTEROCULAR }));
  near(parted.conditions.lips ?? undefined, 0.053);
  assert.deepEqual(reasons(parted), {
    "face.eyePair.left.palpebralFissureHeight": "lips",
    "face.eyePair.right.palpebralFissureHeight": "lips",
    "face.nose.width": "lips",
    "face.mouth.width": "lips",
    "face.mouth.upperVermilionHeight": "depth",
    "face.mouth.lowerVermilionHeight": "lips",
  });
  near(parted.head.face.mouth.width, head.face.mouth.width, 0);
  near(parted.head.face.nose.width, head.face.nose.width, 0);
  near(parted.head.mandibularWidth, 110);
  near(parted.head.face.eyePair.right.palpebralFissureLength, FISSURE);
  // The widest pair decides, so a gap beside the midline parts the lips too.
  const corner: IPhotoFaceFit = fitPhotoFace(head, createPhotoFace({ sites: { 178: [-1, -4.4, 5.2] } }));
  near(corner.conditions.lips ?? undefined, 0.4 / INTEROCULAR, 1e-6);
  assert.equal(reasons(corner)["face.mouth.width"], "lips");
});

test("learned corrections run once and only for a frontal portrait with closed lips", async () => {
  let reads: number = 0;
  const inputs: readonly string[] = Object.keys(FACE_SPANS.spans);
  const axes: readonly string[] = [
    "face.eyePair.left.palpebralFissureLength",
    "face.eyePair.right.palpebralFissureLength",
    "face.mouth.lowerVermilionHeight",
    "face.nose.height",
    "upperLipHeight",
    "upperFacialHeight",
  ];
  const weights: number[][] = axes.map(() => inputs.map(() => 0));
  const model: IFaceModel = {
    inputs, axes,
    mean: inputs.map(() => 0.5), scale: inputs.map(() => 1),
    intercept: axes.map(() => 0.25), maximum: axes.map(() => 0.5),
    get weights(): number[][] {
      ++reads;
      return weights;
    },
    enabled: [true, false, false, true, false, false],
  };
  const fit: IPhotoFaceFit = fitPhotoFace(baseline(), createPhotoFace(), undefined, model);
  assert.equal(reads, 1);
  // Each corrected span is its projection over one minus the 0.25 lost fraction.
  near(fit.head.face.eyePair.left.palpebralFissureLength, FISSURE / 0.75);
  near(fit.head.face.eyePair.right.palpebralFissureLength, FISSURE);
  near(fit.head.face.nose.height, 61 / 0.75);
  assert.deepEqual(fit.estimates.filter((entry) => entry.learned).map((entry) => entry.field),
    ["face.eyePair.left.palpebralFissureLength", "face.nose.height"]);
  const record = await Photo.portraitEvidence(author(fit), fit);
  assert.ok(record);
  assert.deepEqual(record.fields.filter(({ source }) => source === "corrected").map(({ field }) => field),
    ["face.eyePair.left.palpebralFissureLength", "face.nose.height"]);

  const refusals: [IPhotoFace, string][] = [
    [createPhotoFace({ lipGap: 0.5 }), "lips"], [createPhotoFace({ yaw: 8 }), "view"],
  ];
  for (const [face, reason] of refusals) {
    const refused: IPhotoFaceFit = fitPhotoFace(baseline(), face, undefined, model);
    assert.ok(!refused.estimates.some((entry) => entry.learned));
    assert.equal(reasons(refused)["face.nose.height"], reason);
  }
  assert.equal(reads, 1);
});

function author(fit: IPhotoFaceFit): Photo.IAdmission {
  const parameters = { head: fit.head, body: { anatomy: {} } };
  return { parameters, identity: JSON.stringify({ parameters }) };
}

test("a local portrait record preserves scale and omissions and expires on edit", async () => {
  for (const scale of [undefined, 1 / 3, 10]) {
    const fit = fitPhotoFace(baseline(), createPhotoFace(), scale);
    const original = author(fit);
    const record = await Photo.portraitEvidence(original, fit);
    assert.ok(record);
    assert.equal(record.scale, scale === undefined ? "assumed" : "measured");
    assert.ok(record.fields.some(({ field, source }) =>
      field === "face.mouth.upperVermilionHeight" && source === "depth"));
    assert.doesNotMatch(record.document, /mmPerPixel|lipGap|pose|marks|points|value|head\.faceWidth/);
    assert.deepEqual(await Photo.portraitEvidence(original, record.document), record);
    const edited = author({ ...fit, head: { ...fit.head, mandibularWidth: fit.head.mandibularWidth + 1 } });
    assert.equal(await Photo.portraitEvidence(edited, record.document), null);
    const partial = await Photo.portraitEvidence(edited, record.document, original);
    assert.ok(partial);
    assert.deepEqual(partial.fields, record.fields.filter(({ field }) => field !== "mandibularWidth"));
    assert.deepEqual(await Photo.portraitEvidence(edited, partial.document), partial);
    assert.equal(await Photo.portraitEvidence(original, partial.document), null);
    const resized = author({ ...fit, head: { ...fit.head, faceWidth: fit.head.faceWidth + 1 } });
    const kept = await Photo.portraitEvidence(resized, record.document, original);
    // Values read at the assumed width go with it. What the photo could not show stays recorded.
    assert.deepEqual(kept?.fields.map(({ field }) => field),
      record.fields.filter(({ field, source }) => field !== "faceWidth" && (scale !== undefined || source === "depth"))
        .map(({ field }) => field));
    assert.equal(await Photo.portraitEvidence(edited, record.document.replace("depth", "scale"), original), null);
    assert.equal(await Photo.portraitEvidence(edited, fit), null);
    assert.equal(await Photo.portraitEvidence(original, record.document.replace("depth", "scale")), null);
  }
});

test("unusable scales, missing landmarks and out-of-range chords keep the baseline without clipping", () => {
  const head: IAutoMovieHumanHeadIdentity = baseline();
  for (const scale of [null, 0, -1]) {
    const fit: IPhotoFaceFit = fitPhotoFace(head, createPhotoFace(), scale);
    assert.equal(fit.scale, null);
    assert.deepEqual(fit.head, head);
    assert.deepEqual(fit.omissions.map((entry) => entry.reason), FIELDS.map((field) =>
      field === "face.mouth.upperVermilionHeight" ? "depth" : "scale"));
  }
  const limits: IPhotoPartOptions["limits"] = Object.fromEntries(FIELDS.map((field) => [field, { minimum: 1, maximum: 200 }]));
  for (const scale of [Number.MAX_VALUE, Number.MIN_VALUE]) {
    const fit: IPhotoFaceFit = fitPhotoFace(head, createPhotoFace(), scale, undefined, { limits });
    assert.equal(fit.estimates.length, 0);
    assert.ok(fit.omissions.every((entry) => entry.reason === "domain" || entry.reason === "depth"));
  }

  const missing: IPhotoFaceFit = fitPhotoFace(head, createPhotoFace({ sites: { 291: null, 115: null } }));
  assert.equal(reasons(missing)["face.mouth.width"], "landmarks");
  assert.equal(reasons(missing)["face.nose.width"], "landmarks");
  near(missing.head.face.intercanthalWidth, 2 * 18.56432);

  const collapsed: IPhotoFace = createPhotoFace({ sites: { 234: [7, 0.7, -2.4] } });
  assert.equal(fitPhotoFace(head, collapsed).scale, null);
  // One hidden landmark leaves the pose known. A few points span no volume.
  near(fitPhotoFace(head, createPhotoFace({ yaw: 4, sites: { 4: null } })).pose?.yaw, 4);
  const poseless: IPhotoFace = createPhotoFace();
  for (const id of poseless.points.keys()) if (id !== 133 && id !== 362) Reflect.deleteProperty(poseless.points, id);
  const unseen: IPhotoFaceFit = fitPhotoFace(head, poseless, 1 / 3);
  assert.equal(unseen.pose, null);
  assert.equal(reasons(unseen)["face.intercanthalWidth"], "view");
  poseless.points.length = 0;
  const empty: IPhotoFaceFit = fitPhotoFace(head, poseless);
  assert.deepEqual([empty.pose, empty.conditions.lips, empty.scale, empty.estimates.length], [null, null, null, 0]);
});

test("another detector with other point numbers gives the same head", () => {
  const face: IPhotoFace = createPhotoFace({ yaw: 4, roll: 12 });
  const plain: IPhotoFaceFit = fitPhotoFace(baseline(), face, 1 / 3);
  const points: IPhotoFace["points"] = [...face.points].reverse();
  const sites: Record<string, number[]> = Object.fromEntries(Object.entries(MEDIAPIPE_FACE_SITES).map(
    ([name, indices]): [string, number[]] => [name, indices.map((index) => points.length - 1 - index)]));
  assert.deepEqual(fitPhotoFace(baseline(), { ...face, points }, 1 / 3, undefined, { sites }), plain);
});
