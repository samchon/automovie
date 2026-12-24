import "@tensorflow/tfjs-backend-cpu";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it, vi } from "vitest";

import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoSegmentation } from "../../../photo/runtime/structures/IPhotoSegmentation";
import type { IPhotoSegmenterSpec } from "../../../photo/runtime/structures/IPhotoSegmenterSpec";
import { encodeTfliteModel } from "../../test/encodeTfliteModel";
import { TFLITE_SEGMENTER_ENGINE } from "../photo-engine/TFLITE_SEGMENTER_ENGINE";
import type { IPhotoMaskReading } from "../photo-mask/IPhotoMaskReading";
import { segmentPhoto } from "./segmentPhoto";

/**
 * A model whose input is wider than high and whose answer is four times
 * coarser. Its classes are `background`, `red` and `green`, by the stronger colour.
 */
function colours(classes: number): ArrayBuffer {
  const kernel: number[] = classes === 1 ? [1, 0, 0] : [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const bias: number[] = classes === 1 ? [-0.5] : [0.5, 0, 0];
  return encodeTfliteModel({
    tensors: [
      { shape: [1, 192, 256, 3] },
      { shape: [1, 48, 64, 3] },
      { shape: [classes, 1, 1, 3], data: Float32Array.from(kernel) },
      { shape: [classes], data: Float32Array.from(bias) },
      { shape: [1, 48, 64, classes] },
    ],
    inputs: [0],
    outputs: [4],
    operators: [
      { type: 1, inputs: [0], outputs: [1], options: { 0: { byte: 1 }, 1: 4, 2: 4, 3: 4, 4: 4 } },
      { type: 3, inputs: [1, 2, 3], outputs: [4], options: { 1: 1, 2: 1 } },
    ],
  });
}

/** A dark photo with a red disc on the left and a green one on the right. */
function discs(width: number, height: number, radius: number): ImageData {
  const data: Uint8ClampedArray<ArrayBuffer> = new Uint8ClampedArray(4 * width * height);
  for (let i: number = 0; i < width * height; ++i) {
    const x: number = i % width + 0.5,
      y: number = Math.floor(i / width) + 0.5;
    if (Math.hypot(x - width / 4, y - height / 2) < radius) data[4 * i] = 255;
    if (Math.hypot(x - (3 * width) / 4, y - height / 2) < radius) data[4 * i + 1] = 255;
    data[4 * i + 3] = 255;
  }
  return { width, height, data, colorSpace: "srgb" };
}

async function segment(
  model: ArrayBuffer,
  image: ImageData,
  patch: Partial<IPhotoSegmenterSpec> = {},
): Promise<IPhotoDetectorResult<IPhotoSegmentation>> {
  const spec: IPhotoSegmenterSpec = {
    id: "colours",
    engine: "tflite-segmenter",
    classes: ["background", "red", "green"],
    graphs: {
      model: {
        folder: "colours/1",
        files: [{
          name: "colours.tflite",
          bytes: model.byteLength,
          sha256: createHash("sha256").update(new Uint8Array(model)).digest("hex"),
        }],
      },
    },
    ...patch,
  };
  vi.stubGlobal("fetch", async (): Promise<Response> => new Response(model));
  try {
    return await segmentPhoto(
      { image, models: "/models/photo", spec, backend: "cpu" },
      { "tflite-segmenter": TFLITE_SEGMENTER_ENGINE },
      "https://example.org/",
    );
  } finally {
    vi.unstubAllGlobals();
  }
}

describe("segmentPhoto", () => {
  it("keeps a disc round in photos of any proportions", async () => {
    for (const [width, height, radius] of [[640, 360, 80], [360, 640, 60], [256, 192, 30], [128, 96, 16]] as const) {
      const result = await segment(colours(3), discs(width, height, radius));
      assert.ok(result.success);
      assert.equal(result.value.labels.length, width * height);
      // One cell of the answer covers this many pixels of the photo.
      const cell: number = 4 / Math.min(256 / width, 192 / height);
      for (const [index, center] of [[1, width / 4], [2, (3 * width) / 4]] as const) {
        const reading: IPhotoMaskReading = result.value.classes[index]!.reading!;
        assert.ok(Math.abs(reading.right - reading.left + 1 - 2 * radius) <= cell);
        assert.ok(Math.abs(reading.bottom - reading.top + 1 - 2 * radius) <= cell);
        assert.ok(Math.abs((reading.left + reading.right + 1) / 2 - center) <= cell / 2);
        assert.equal(reading.cropped, false);
      }
    }
  });

  it("reads a model with a single foreground score", async () => {
    const result = await segment(colours(1), discs(320, 240, 40), { classes: ["background", "red"] });
    assert.ok(result.success);
    assert.ok(Math.abs(result.value.classes[1]!.reading!.right - 119) <= 5);
    assert.equal(result.value.labels[120 * 320 + 240], 0);
  });

  it("names the model and what is wrong with it", async () => {
    const photo: ImageData = discs(64, 48, 8);
    const count = await segment(colours(3), photo, { classes: ["background", "red"] });
    assert.ok(!count.success);
    assert.match(count.message, /3 masks for 2 classes/);
    const option = await segment(colours(3), photo, { options: { mean: 0.5 } });
    assert.ok(!option.success);
    assert.match(option.message, /colours: .*no option mean/);
    const file = await segment(new ArrayBuffer(64), photo);
    assert.ok(!file.success);
    assert.equal(file.reason, "model");
    assert.match(file.message, /colours: .*no TensorFlow Lite model/);
  });
});
