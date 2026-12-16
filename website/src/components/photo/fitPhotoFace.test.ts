import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPhotoFace } from "../../recovery/structures/IPhotoFace";
import { FACE_AXES, FACE_INPUTS } from "../../recovery/internal/face-fit/faceProjection";
import { fitPhotoFace } from "./fitPhotoFace";

function baseline(): IAutoMovieHumanHeadIdentity {
  const ear = { length: 60, breadth: 32, protrusion: 15 };
  const eye = { palpebralFissureLength: 28, palpebralFissureHeight: 10 };
  return {
    length: 180, cephalicIndex: 80, circumference: 550, height: 230,
    faceHeight: 120, faceWidth: 140, mandibularWidth: 110, minimumFrontalWidth: 100,
    mouthOpening: 45, mandibularLaterotrusion: 9, earPair: { left: ear, right: ear },
    face: {
      intercanthalWidth: 31, eyePair: { left: eye, right: eye },
      mouth: { width: 44, upperVermilionHeight: 8, lowerVermilionHeight: 10 },
      nose: { width: 35, height: 50, protrusion: 20 },
    },
  };
}

function front(): IPhotoFace {
  const face: IPhotoFace = {
    region: { left: 0, top: 0, width: 500, height: 500 },
    scaleX: 2, scaleY: 2, points: Array.from({ length: 468 }, () => ({ x: 250, y: 250 })),
  };
  const points = face.points;
  points[234] = { x: 90, y: 210 };
  points[454] = { x: 410, y: 210 };
  points[133] = { x: 218, y: 180 };
  points[362] = { x: 282, y: 180 };
  points[33] = { x: 170, y: 144 };
  points[263] = { x: 348, y: 180 };
  points[98] = { x: 210, y: 240 };
  points[327] = { x: 290, y: 240 };
  points[61] = { x: 200, y: 300 };
  points[291] = { x: 300, y: 300 };
  return face;
}

// The synthetic coordinates and scales are exact binary fractions.
function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12);
}

test("original photo scale and subject laterality survive a resized crop and tilted eye chord", () => {
  const seed = baseline();
  const { head, estimates } = fitPhotoFace(seed, front(), 0.5);
  near(head.faceWidth, 160);
  near(head.face.intercanthalWidth, 32);
  near(head.face.eyePair.left.palpebralFissureLength, 33);
  // A 3:4:5 triangle with 36 and 48 pixel legs.
  near(head.face.eyePair.right.palpebralFissureLength, 30);
  near(head.face.mouth.width, 50);
  near(head.face.nose.width, 40);
  near(head.face.nose.protrusion, 20);
  near(seed.face.nose.width, 35);
  near(seed.face.eyePair.left.palpebralFissureLength, 28);
  assert.equal(estimates.length, 6);
});

test("without a scale, the inner eye span is one fifth of the baseline cheek width", () => {
  const { head, estimates } = fitPhotoFace(baseline(), front());
  near(head.faceWidth, 140);
  near(head.face.intercanthalWidth, 28);
  assert.ok(!estimates.some((entry) => entry.field === "faceWidth"));
});

test("learned spans replace only supported measurements and require complete front evidence", () => {
  const face = front();
  face.points[8] = { x: 250, y: 160 };
  face.points[2] = { x: 250, y: 256 };
  face.points[13] = face.points[14] = { x: 250, y: 300 };
  face.points[17] = { x: 250, y: 316 };
  const model = {
    mean: FACE_INPUTS.map(() => 0.5), scale: FACE_INPUTS.map(() => 1),
    intercept: FACE_AXES.map(() => 0.25), maximum: FACE_AXES.map(() => 0.5),
    weights: FACE_AXES.map(() => FACE_INPUTS.map(() => 0)),
    enabled: [true, false, false, true, false, false],
  };
  const fit = fitPhotoFace(baseline(), face, 0.5, model);
  near(fit.head.face.eyePair.left.palpebralFissureLength, 44);
  near(fit.head.face.eyePair.right.palpebralFissureLength, 30);
  near(fit.head.face.nose.height, 64);
  assert.equal(fit.estimates.filter(item => item.learned).length, 2);
  assert.equal(fit.estimates.filter(item => item.field === "face.eyePair.left.palpebralFissureLength").length, 1);
  face.points[8] = face.points[2]!;
  const partial = fitPhotoFace(baseline(), face, 0.5, model);
  near(partial.head.face.eyePair.left.palpebralFissureLength, 33);
  near(partial.head.face.nose.height, 50);
  assert.ok(!partial.estimates.some(item => item.learned));
});

test("jaw, eyelids and lip bands remain independent even at the accepted height limits", () => {
  const face = front();
  const p = face.points;
  p[172] = { x: 130, y: 350 };
  p[397] = { x: 370, y: 350 };
  p[386] = { x: 315, y: 177 };
  p[374] = { x: 315, y: 183 };
  p[159] = { x: 194, y: 142 };
  p[145] = { x: 194, y: 182 };
  p[0] = { x: 250, y: 288 };
  p[13] = p[14] = { x: 250, y: 300 };
  p[17] = { x: 250, y: 314 };
  const { head, estimates } = fitPhotoFace(baseline(), face, 0.5);
  near(head.mandibularWidth, 120);
  near(head.face.eyePair.left.palpebralFissureHeight, 3);
  near(head.face.eyePair.right.palpebralFissureHeight, 20);
  near(head.face.mouth.upperVermilionHeight, 6);
  near(head.face.mouth.lowerVermilionHeight, 7);
  assert.equal(new Set(estimates.map((item) => item.field)).size, 11);
});

test("reject invalid scale, missing points, collapsed anchors and out-of-domain chords without clipping", () => {
  const seed = baseline();
  const face = front();
  for (const scale of [0, -1, Infinity, NaN, Number.MAX_VALUE, Number.MIN_VALUE])
    assert.equal(fitPhotoFace(seed, face, scale).estimates.length, 0);
  face.points[454] = face.points[234]!;
  assert.equal(fitPhotoFace(seed, face).estimates.length, 0);
  face.points[327] = { x: NaN, y: 240 };
  face.points[291] = { x: 381, y: 300 };
  const partial = fitPhotoFace(seed, face, 0.5);
  near(partial.head.face.nose.width, 35);
  near(partial.head.face.mouth.width, 44);
  near(partial.head.face.intercanthalWidth, 32);
  face.points.length = 0;
  assert.equal(fitPhotoFace(seed, face, 0.5).estimates.length, 0);
});
