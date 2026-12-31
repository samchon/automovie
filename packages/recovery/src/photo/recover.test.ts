import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieRecoveryPhoto } from "../index";
import { createPhotoFace } from "../internal/test/createPhotoFace";
import { createPhotoHead } from "../internal/test/createPhotoHead";

function fixture(): AutoMovieRecoveryPhoto.IPhotoRequest {
  const image: Blob = new Blob([
    '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="1000"><rect x="100" y="100" width="150" height="800"/></svg>',
  ], { type: "image/svg+xml" });
  return {
    images: [{ type: "front", image }, { type: "side", image }],
    baseline: { head: createPhotoHead() },
    stature: 1600,
    portrait: { index: 0, region: { left: 0, top: 100, width: 512, height: 150 } },
    reader: {
      async read(source, region) {
        assert.equal(source, image);
        // A frontal face with a 75-pixel cheek chord.
        const { points } = createPhotoFace({ pixelsPerCentimetre: 75 / 14, origin: { x: 137.5, y: 140 } });
        return {
          success: true, value: {
            backend: "cpu", width: 512, height: 1000, person: null,
            face: region ? { region, scaleX: 1, scaleY: 1, points } : null,
          },
        };
      },
    },
    confirm({ height }, index): AutoMovieRecoveryPhoto.IMarks {
      const span: AutoMovieRecoveryPhoto.IEdges = { left: 100, right: 250, y: 400 };
      return {
        levels: { floor: height - 100, stature: 100 },
        spans: index === 0 ? { chestBreadth: span } : { chestDepth: span },
      };
    },
  };
}

test("images produce editable dimensions from confirmed views and the selected portrait", async () => {
  const request: AutoMovieRecoveryPhoto.IPhotoRequest = fixture();
  const result = await AutoMovieRecoveryPhoto.recover(request);
  assert.ok(result.success);
  const { parameters, measurement, face, faceFindings } = result.value;
  // 800 pixels span 1600 mm. A 150-pixel outline is 300 mm and the cheek chord is half as wide.
  assert.ok(nclose(parameters.body.anatomy.chestBreadth!, 300, 1e-9));
  assert.ok(nclose(parameters.body.anatomy.chestDepth!, 300, 1e-9));
  assert.ok(nclose(parameters.head.faceWidth, 150, 1e-9));
  assert.equal(face[0]!.field, "faceWidth");
  assert.deepEqual(faceFindings?.scale, { type: "measured", mmPerPixel: 2 });
  assert.deepEqual(faceFindings?.omissions, [{ field: "face.mouth.upperVermilionHeight", reason: "depth" }]);
  assert.ok(measurement.defaulted.includes("chestCircumference"));
  parameters.body.anatomy.chestBreadth = 280;
  assert.ok(nclose(measurement.anatomy.chestBreadth!, 300, 1e-9));
  const relative = await AutoMovieRecoveryPhoto.recover({ ...request, stature: undefined });
  assert.ok(relative.success);
  assert.equal(relative.value.parameters.body.anatomy.chestBreadth, undefined);
  const breadth = relative.value.measurement.fields.find((field) => field.field === "chestBreadth");
  assert.ok(breadth?.type === "relative");
  assert.ok(nclose(breadth.ratios[0]!.ratio, 0.1875, 1e-12));
});

test("two waist outlines leave the abdominal layers for the author to measure", async () => {
  const result = await AutoMovieRecoveryPhoto.recover({
    ...fixture(),
    confirm({ height }, index): AutoMovieRecoveryPhoto.IMarks {
      const span: AutoMovieRecoveryPhoto.IEdges = { left: 100, right: index === 0 ? 240 : 210, y: 400, evidence: "surface" };
      return {
        levels: { floor: height - 100, stature: 100, waistHeight: 400 },
        spans: index === 0 ? { waistBreadth: span } : { waistDepth: span },
      };
    },
  });
  assert.ok(result.success);
  const { parameters, measurement } = result.value;
  assert.ok(nclose(measurement.anatomy.waistBreadth!, 280, 1e-9));
  assert.ok(nclose(measurement.anatomy.waistDepth!, 220, 1e-9));
  for (const key of ["rectusAbdominisThickness", "abdominalSubcutaneousFatThickness"] as const) {
    assert.equal(Object.hasOwn(parameters.body.anatomy, key), false);
    parameters.body.anatomy[key] = key === "rectusAbdominisThickness" ? 14 : 28;
    assert.equal(Object.hasOwn(measurement.anatomy, key), false);
    assert.ok(measurement.defaulted.includes(key), key);
  }
});

test("a request without photos keeps the baseline and an unreadable photo is never confirmed", async () => {
  const calls: string[] = [];
  const request: AutoMovieRecoveryPhoto.IPhotoRequest = {
    ...fixture(),
    reader: { async read() {
      calls.push("read");
      return { success: false, reason: "decode", message: "Image unavailable." };
    } },
    confirm(): never { throw new Error("Cannot confirm an unreadable photo."); },
  };
  const invalid = await AutoMovieRecoveryPhoto.recover({ ...request, images: [], stature: 0 });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map((e) => e.path), ["$input.images", "$input.portrait.index", "$input.stature"]);
  assert.deepEqual(calls, []);
  assert.equal(invalid.value.parameters.head.faceWidth, request.baseline.head.faceWidth);
  const failed = await AutoMovieRecoveryPhoto.recover(request);
  assert.ok(!failed.success);
  assert.deepEqual(failed.errors.map((e) => e.path), ["$input.images[0].image", "$input.images[1].image"]);
  assert.equal(failed.errors[0]!.value, "decode");
  assert.deepEqual(calls, ["read", "read"]);
  assert.equal(failed.value.views.length, 2);
});

test("one unreadable photo keeps its place and the next one is measured", async () => {
  const request: AutoMovieRecoveryPhoto.IPhotoRequest = fixture();
  let reads: number = 0;
  const result = await AutoMovieRecoveryPhoto.recover({
    ...request,
    reader: { async read(...args) {
      return reads++ === 0
        ? { success: false, reason: "decode", message: "Image unavailable." }
        : request.reader!.read(...args);
    } },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((e) => e.path), ["$input.images[0].image"]);
  // The side photo still spans 1600 mm over 800 pixels.
  assert.ok(nclose(result.value.parameters.body.anatomy.chestDepth!, 300, 1e-9));
  assert.equal(result.value.parameters.body.anatomy.chestBreadth, undefined);
  assert.equal(result.value.parameters.head.faceWidth, request.baseline.head.faceWidth);
});

test("an unreadable portrait beside a readable one is told once, as the photo that it is", async () => {
  const request: AutoMovieRecoveryPhoto.IPhotoRequest = fixture();
  const [front]: readonly AutoMovieRecoveryPhoto.IPhotoRequest["images"][number][] = request.images;
  const { region } = request.portrait!;
  let reads: number = 0;
  const result = await AutoMovieRecoveryPhoto.recover({
    ...request,
    images: [front!, front!],
    portrait: { index: 0, region, neutral: { tolerance: 1, views: [{ index: 1, region }] } },
    reader: { async read(...args) {
      return reads++ === 1
        ? { success: false, reason: "decode", message: "Image unavailable." }
        : request.reader!.read(...args);
    } },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((e) => e.path), ["$input.images[1].image"]);
  assert.ok(nclose(result.value.parameters.head.faceWidth, 150, 1e-9));
});

test("aborting confirmation prevents later reads and incomplete references cannot silently change scale", async () => {
  const controller: AbortController = new AbortController();
  const request: AutoMovieRecoveryPhoto.IPhotoRequest = fixture();
  await assert.rejects(AutoMovieRecoveryPhoto.recover({
    ...request, signal: controller.signal,
    confirm(detection, index) {
      assert.equal(index, 0);
      controller.abort();
      return request.confirm(detection, index);
    },
  }), { name: "AbortError" });
  const incomplete = await AutoMovieRecoveryPhoto.recover({
    ...request,
    confirm: () => ({ levels: {}, spans: {}, pixels: 100 }),
  });
  assert.ok(!incomplete.success);
  assert.deepEqual(incomplete.errors.map((e) => e.path), ["$input.views[0].reference", "$input.views[1].reference"]);
});

test("editing a recovered baseline cannot mutate the caller's head or the other view's marks", async () => {
  const request: AutoMovieRecoveryPhoto.IPhotoRequest = fixture();
  const shared: AutoMovieRecoveryPhoto.IMarks = { levels: { stature: 100, floor: 900 }, spans: {} };
  const original: number = request.baseline.head.earPair.left.length;
  const result = await AutoMovieRecoveryPhoto.recover({
    ...request, portrait: undefined,
    confirm(_detection, index): AutoMovieRecoveryPhoto.IMarks {
      shared.levels.waistHeight = index === 0 ? 400 : 410;
      return shared;
    },
  });
  assert.ok(result.success);
  assert.equal(result.value.faceFindings, null);
  result.value.parameters.head.earPair.left.length += 5;
  assert.ok(nclose(request.baseline.head.earPair.left.length, original, 0));
  assert.ok(nclose(result.value.measurement.anatomy.waistHeight!, 990, 1e-9));
});

test("an invalid portrait crop reaches no detector and leaves the body measured", async () => {
  const request: AutoMovieRecoveryPhoto.IPhotoRequest = fixture();
  const crops: (AutoMovieRecoveryPhoto.IPhotoRegion | null)[] = [];
  const result = await AutoMovieRecoveryPhoto.recover({
    ...request, portrait: { index: 0, region: { top: 0, left: 0, width: -1, height: 4 } },
    reader: { async read(image, region, signal) {
      crops.push(region);
      return request.reader!.read(image, region, signal);
    } },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((e) => e.path), ["$input.portrait.region"]);
  assert.deepEqual(crops, [null, null]);
  assert.ok(nclose(result.value.parameters.body.anatomy.chestBreadth!, 300, 1e-9));
  assert.equal(result.value.faceFindings, null);
});

test("corrected landmarks refit without another read or confirmation", async () => {
  const request: AutoMovieRecoveryPhoto.IPhotoRequest = fixture();
  const direct = await AutoMovieRecoveryPhoto.recover(request);
  assert.ok(direct.success);
  const calls: string[] = [];
  const observed = await AutoMovieRecoveryPhoto.observe({
    ...request,
    reader: { async read(...args) {
      calls.push("read");
      return request.reader!.read(...args);
    } },
    confirm(detection, index) {
      calls.push("confirm");
      if (detection.face) detection.face.points[454]!.x += 10;
      return request.confirm(detection, index);
    },
  });
  assert.ok(observed.success);
  const views: AutoMovieRecoveryPhoto.IPhotoObservation[] = observed.value;
  const original = AutoMovieRecoveryPhoto.fit({ ...request, views });
  assert.ok(original.success);
  assert.ok(nclose(original.value.parameters.head.faceWidth, direct.value.parameters.head.faceWidth, 1e-9));
  views[0]!.face!.points[454]!.x += 2;
  views[0]!.marks.spans.chestBreadth!.right = 255;
  const corrected = AutoMovieRecoveryPhoto.fit({ ...request, views });
  assert.ok(corrected.success);
  assert.ok(nclose(corrected.value.parameters.head.faceWidth, 154, 1e-9));
  assert.ok(nclose(corrected.value.parameters.body.anatomy.chestBreadth!, 310, 1e-9));
  assert.ok(nclose(original.value.views[0]!.marks.spans.chestBreadth!.right!, 250, 0));
  assert.deepEqual(calls, ["read", "confirm", "read", "confirm"]);
});

function neutralRequest(): AutoMovieRecoveryPhoto.IPhotoFitRequest {
  const primary: AutoMovieRecoveryPhoto.IPhotoFace = createPhotoFace({ sites: { 172: null } });
  const extra: AutoMovieRecoveryPhoto.IPhotoFace = createPhotoFace({ pixelsPerCentimetre: 20 });
  extra.points[454]!.x += 1;
  return {
    baseline: fixture().baseline,
    portrait: {
      index: 1, region: primary.region,
      neutral: { tolerance: 1, views: [{ index: 0, region: extra.region }] },
    },
    views: [
      { type: "front", face: extra, marks: { levels: {}, spans: {}, length: 10, pixels: 20 } },
      { type: "front", face: primary, marks: { levels: {}, spans: {}, length: 10, pixels: 30 } },
    ],
  };
}

test("calibrated views fill an omitted jaw while the selected cheek width wins unchanged", () => {
  const request: AutoMovieRecoveryPhoto.IPhotoFitRequest = neutralRequest();
  const single = AutoMovieRecoveryPhoto.fit({ ...request, portrait: { ...request.portrait!, neutral: undefined } });
  const combined = AutoMovieRecoveryPhoto.fit(request);
  assert.ok(single.success && combined.success);
  assert.ok(single.value.faceFindings?.omissions.some(({ field }) => field === "mandibularWidth"));
  assert.ok(!combined.value.faceFindings?.omissions.some(({ field }) => field === "mandibularWidth"));
  assert.ok(nclose(combined.value.parameters.head.faceWidth, 140, 1e-9));
  assert.ok(nclose(combined.value.parameters.head.mandibularWidth, 110, 1e-9));
  assert.equal(combined.value.faceSources?.mandibularWidth, 0);
  assert.equal(combined.value.faceSources?.faceWidth, 1);
});

test("missing, unscaled, turned, expressive or inconsistent portraits are named and leave the comparable one", () => {
  for (const face of [
    null, createPhotoFace({ yaw: 20, pixelsPerCentimetre: 20 }),
    createPhotoFace({ lipGap: 1, pixelsPerCentimetre: 20 }), createPhotoFace(),
  ]) {
    const request: AutoMovieRecoveryPhoto.IPhotoFitRequest = neutralRequest();
    request.views[0]!.face = face;
    const result = AutoMovieRecoveryPhoto.fit(request);
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.path, "$input.views[0].face");
    assert.ok(nclose(result.value.parameters.head.faceWidth, 140, 1e-9));
    assert.equal(result.value.faceSources?.faceWidth, 1);
  }
  const request: AutoMovieRecoveryPhoto.IPhotoFitRequest = neutralRequest();
  request.views[1]!.marks = { levels: {}, spans: {} };
  const unscaled = AutoMovieRecoveryPhoto.fit(request);
  assert.ok(!unscaled.success);
  assert.equal(unscaled.errors[0]!.path, "$input.views[1].face");
  // The additional view alone shapes the head. Its cheek chord is half a millimetre wider.
  assert.deepEqual(new Set(Object.values(unscaled.value.faceSources!)), new Set([0]));
  assert.ok(nclose(unscaled.value.parameters.head.faceWidth, 140.5, 1e-9));
});

test("invalid neutral selections report independent failures and leave the selected portrait", async () => {
  const request: AutoMovieRecoveryPhoto.IPhotoRequest = fixture();
  const result = await AutoMovieRecoveryPhoto.recover({
    ...request,
    portrait: { ...request.portrait!, neutral: {
      tolerance: -1, views: [request.portrait!, { ...request.portrait!, index: 1 }],
    } },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ path }) => path), [
    "$input.portrait.neutral.tolerance",
    "$input.portrait.neutral.views[0].index",
    "$input.portrait.neutral.views[1].index",
  ]);
  assert.ok(nclose(result.value.parameters.head.faceWidth, 150, 1e-9));
});

test("live recovery reads each selected crop once and attributes the supplemental field", async () => {
  const request: AutoMovieRecoveryPhoto.IPhotoRequest = fixture();
  const fit: AutoMovieRecoveryPhoto.IPhotoFitRequest = neutralRequest();
  const crops: (AutoMovieRecoveryPhoto.IPhotoRegion | null)[] = [];
  const result = await AutoMovieRecoveryPhoto.recover({
    ...request, portrait: fit.portrait,
    images: [request.images[0]!, request.images[0]!],
    reader: { async read(_image, region) {
      const { face } = fit.views[crops.length]!;
      crops.push(region);
      return { success: true, value: { backend: "cpu", width: 1000, height: 1000, person: null, face } };
    } },
    confirm: (_detection, index) => fit.views[index]!.marks,
  });
  assert.ok(result.success);
  assert.equal(crops.length, 2);
  assert.equal(crops[0], fit.portrait!.neutral!.views[0]!.region);
  assert.equal(crops[1], fit.portrait!.region);
  assert.equal(result.value.faceSources?.mandibularWidth, 0);
  assert.ok(nclose(result.value.parameters.head.mandibularWidth, 110, 1e-9));
});
