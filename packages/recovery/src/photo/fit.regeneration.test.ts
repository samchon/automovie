import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieRecoveryHumanPhoto, AutoMovieRecoveryPhoto } from "../index";
import { createPhotoFace } from "../internal/test/createPhotoFace";
import { createPhotoHead } from "../internal/test/createPhotoHead";

test("a saved metric proposal regenerates after the portrait and the first edit are discarded", async () => {
  const face = createPhotoFace({ pixelsPerCentimetre: 5, roll: 12, sites: { 172: null } });
  const portrait = { index: 0, region: face.region };
  const observed = await AutoMovieRecoveryPhoto.observe({
    images: [{ type: "front", image: new Blob() }],
    portrait,
    reader: {
      async read() {
        return { success: true, value: { backend: "cpu", width: 1000, height: 1000, person: null, face } };
      },
    },
    confirm: () => ({
      levels: { floor: 900, stature: 100 },
      spans: { chestBreadth: { left: 410, right: 590, y: 320 } },
    }),
  });
  assert.ok(observed.success);
  face.points.length = 0;
  const baseline = { head: createPhotoHead() };
  baseline.head.mandibularWidth = 104;
  const request = { baseline, portrait, views: observed.value };
  const calibrated = AutoMovieRecoveryPhoto.fit({ ...request, stature: 1600 });
  const relative = AutoMovieRecoveryPhoto.fit(request);
  assert.ok(calibrated.success && relative.success);
  assert.equal(relative.value.parameters.body.anatomy.chestBreadth, undefined);
  const width = relative.value.measurement.fields.find(({ field }) => field === "chestBreadth");
  assert.ok(width?.type === "relative" && nclose(width.ratios[0]!.ratio, 0.225, 1e-12));
  const { parameters, measurement, faceFindings } = calibrated.value;
  assert.equal(faceFindings?.scale?.type, "measured");
  assert.equal(relative.value.faceFindings?.scale?.type, "assumed");
  assert.ok(faceFindings?.omissions.some(({ field }) => field === "mandibularWidth"));
  const saved = JSON.stringify({ baseline: { head: parameters.head }, measurement } satisfies AutoMovieRecoveryHumanPhoto.IProposal);
  observed.value.length = 0;
  parameters.head.face.eyePair.left.palpebralFissureHeight = 20;
  measurement.anatomy.chestBreadth = 200;
  const first = AutoMovieRecoveryHumanPhoto.parameters(JSON.parse(saved));
  first.body.anatomy.chestBreadth = 400;
  first.head.mandibularWidth = 120;
  const restored = AutoMovieRecoveryHumanPhoto.parameters(JSON.parse(saved));
  // At 2 mm per pixel the 180 px span is 360 mm. The occluded jaw keeps its prior.
  assert.ok(nclose(restored.body.anatomy.chestBreadth!, 360, 1e-9));
  assert.ok(nclose(restored.head.mandibularWidth, 104, 0));
  assert.ok(nclose(restored.head.face.eyePair.left.palpebralFissureHeight, 7.5, 1e-9));
  assert.ok(nclose(restored.head.face.eyePair.right.palpebralFissureHeight, 6, 1e-9));
});

test("baseline sex and distal extremities survive photo fitting and proposal assembly without aliasing", () => {
  const extremities = {
    hands: {
      left: { handLength: 193, palmLength: 116, handBreadth: 90, thumbLength: 58 },
      right: { handLength: 193, palmLength: 116, handBreadth: 90, thumbLength: 58 },
    },
    feet: {
      left: { footLength: 268, footBreadth: 99, ankleHeight: 79 },
      right: { footLength: 268, footBreadth: 99, ankleHeight: 79 },
    },
  };
  const proposal: AutoMovieRecoveryHumanPhoto.IProposal = {
    baseline: {
      head: createPhotoHead(),
      sex: "male",
      extremities,
    },
  };
  const assembled = AutoMovieRecoveryHumanPhoto.parameters(proposal);
  extremities.hands.left.handLength = 210;
  extremities.feet.right.footLength = 290;
  assert.equal(assembled.body.anatomy.sex, "male");
  assert.equal(assembled.body.anatomy.stature, undefined);
  assert.equal(assembled.extremities?.hands?.left.handLength, 193);
  assert.equal(assembled.extremities?.feet?.right.footLength, 268);
});
