import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieRecoveryPhoto as Photo } from "../index";
import { createPhotoHead } from "../internal/test/createPhotoHead";

function fixture(): Photo.IPhotoRequest {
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
        const points: Photo.IPhotoFacePoint[] = Array.from({ length: 468 }, () => ({ x: 100, y: 140 }));
        points[454] = { x: 175, y: 140 };
        return {
          success: true, value: {
            backend: "cpu", width: 512, height: 1000, person: null,
            face: region ? { region, scaleX: 1, scaleY: 1, points } : null,
          },
        };
      },
    },
    confirm({ height }, index): Photo.IMarks {
      const span: Photo.IEdges = { left: 100, right: 250, y: 400 };
      return {
        levels: { floor: height - 100, stature: 100 },
        spans: index === 0 ? { chestBreadth: span } : { chestDepth: span },
      };
    },
  };
}

test("images produce editable dimensions from confirmed views and the selected portrait", async () => {
  const request: Photo.IPhotoRequest = fixture();
  const result = await Photo.recover(request);
  assert.ok(result.success);
  const { parameters, measurement, face } = result.value;
  // 800 pixels span 1600 mm. A 150-pixel outline is 300 mm and the cheek chord is half as wide.
  assert.ok(nclose(parameters.body.anatomy.chestBreadth!, 300, 1e-9));
  assert.ok(nclose(parameters.body.anatomy.chestDepth!, 300, 1e-9));
  assert.ok(nclose(parameters.head.faceWidth, 150, 1e-9));
  assert.equal(face[0]!.field, "faceWidth");
  assert.ok(measurement.defaulted.includes("chestCircumference"));
  parameters.body.anatomy.chestBreadth = 280;
  assert.ok(nclose(measurement.anatomy.chestBreadth!, 300, 1e-9));
  const relative = await Photo.recover({ ...request, stature: undefined });
  assert.ok(relative.success);
  assert.equal(relative.value.parameters.body.anatomy.chestBreadth, undefined);
  const breadth = relative.value.measurement.fields.find((field) => field.field === "chestBreadth");
  assert.ok(breadth?.type === "relative");
  assert.ok(nclose(breadth.ratios[0]!.ratio, 0.1875, 1e-12));
});

test("invalid requests do no live work and detector failure stops before confirmation", async () => {
  const calls: string[] = [];
  const request: Photo.IPhotoRequest = {
    ...fixture(),
    reader: { async read() {
      calls.push("read");
      return { success: false, reason: "decode", message: "Image unavailable." };
    } },
    confirm(): never { throw new Error("Cannot confirm an unreadable photo."); },
  };
  const invalid = await Photo.recover({ ...request, images: [], stature: NaN });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map((e) => e.path), ["$input.images", "$input.portrait.index", "$input.stature"]);
  assert.deepEqual(calls, []);
  const failed = await Photo.recover(request);
  assert.ok(!failed.success);
  assert.equal(failed.errors[0]!.path, "$input.images[0].image");
  assert.equal(failed.errors[0]!.value, "decode");
  assert.deepEqual(calls, ["read"]);
});

test("aborting confirmation prevents later reads and incomplete references cannot silently change scale", async () => {
  const controller: AbortController = new AbortController();
  const request: Photo.IPhotoRequest = fixture();
  await assert.rejects(Photo.recover({
    ...request, signal: controller.signal,
    confirm(detection, index) {
      assert.equal(index, 0);
      controller.abort();
      return request.confirm(detection, index);
    },
  }), { name: "AbortError" });
  const incomplete = await Photo.recover({
    ...request,
    confirm: () => ({ levels: {}, spans: {}, pixels: 100 }),
  });
  assert.ok(!incomplete.success);
  assert.deepEqual(incomplete.errors.map((e) => e.path), ["$input.views[0].reference", "$input.views[1].reference"]);
});

test("editing a recovered baseline cannot mutate the caller's head or the other view's marks", async () => {
  const request: Photo.IPhotoRequest = fixture();
  const shared: Photo.IMarks = { levels: { stature: 100, floor: 900 }, spans: {} };
  const original: number = request.baseline.head.earPair.left.length;
  const result = await Photo.recover({
    ...request, portrait: undefined,
    confirm(_detection, index): Photo.IMarks {
      shared.levels.waistHeight = index === 0 ? 400 : 410;
      return shared;
    },
  });
  assert.ok(result.success);
  result.value.parameters.head.earPair.left.length += 5;
  assert.ok(nclose(request.baseline.head.earPair.left.length, original, 0));
  assert.ok(nclose(result.value.measurement.anatomy.waistHeight!, 990, 1e-9));
});

test("an invalid portrait crop cannot start a detector", async () => {
  const request: Photo.IPhotoRequest = fixture();
  const rejected = await Photo.recover({
    ...request, portrait: { index: 0, region: { top: 0, left: 0, width: NaN, height: 4 } },
    reader: { async read(): Promise<never> { throw new Error("Crop must be admitted first"); } },
  });
  assert.ok(!rejected.success);
  assert.equal(rejected.errors[0]!.path, "$input.portrait.region");
});
