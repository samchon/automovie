import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IPhotoEngineInstance } from "../../../photo/runtime/structures/IPhotoEngineInstance";
import type { IPhotoSegmentation } from "../../../photo/runtime/structures/IPhotoSegmentation";
import { readPhotoSegmentation } from "./readPhotoSegmentation";
import { selectPhotoHair } from "./selectPhotoHair";

const IMAGE: Pick<ImageData, "width" | "height" | "data"> = {
  width: 4,
  height: 2,
  data: Uint8ClampedArray.from({ length: 32 }, (_: unknown, i: number): number =>
    i % 4 === 3 ? 255 : 10 * Math.floor(i / 4) + (i % 4)),
};

function mask(width: number, height: number, probabilities: number[]): IPhotoEngineInstance {
  return { score: null, points: [], mask: { width, height, probabilities: Float32Array.from(probabilities) } };
}

describe("readPhotoSegmentation", () => {
  it("labels three classes, gives ties to the first and measures each", () => {
    const read: IPhotoSegmentation = readPhotoSegmentation(IMAGE, ["background", "skin", "hair"], [
      mask(4, 2, [0.5, 0.2, 0.2, 0.4, 1, 1, 1, 1]),
      mask(4, 2, [0.5, 0.7, 0.2, 0.2, 0, 0, 0, 0]),
      mask(4, 2, [0.0, 0.1, 0.6, 0.4, 0, 0, 0, 0]),
    ]);
    assert.deepEqual([...read.labels], [0, 1, 2, 0, 0, 0, 0, 0]);
    assert.deepEqual(
      read.classes.map(({ name, reading }) => [name, reading?.count, reading?.left, reading?.right]),
      [["background", 6, 0, 3], ["skin", 1, 1, 1], ["hair", 1, 2, 2]],
    );
    assert.deepEqual([...selectPhotoHair(read).mask], [0, 0, 1, 0, 0, 0, 0, 0]);
    assert.deepEqual([...selectPhotoHair(read).reading!.pixel], [20, 21, 22, 255]);
  });

  it("reads masks that are coarser than the photo", () => {
    const read: IPhotoSegmentation = readPhotoSegmentation(IMAGE, ["a", "b"], [
      mask(2, 1, [1, 0]),
      mask(2, 1, [0, 1]),
    ]);
    assert.deepEqual([...read.labels], [0, 0, 1, 1, 0, 0, 1, 1]);
  });

  it("refuses another number of masks and a segmenter without hair", () => {
    assert.throws(() => readPhotoSegmentation(IMAGE, ["a", "b"], [mask(1, 1, [1])]), /1 masks for 2 classes/);
    const read: IPhotoSegmentation = readPhotoSegmentation(IMAGE, ["a"], [mask(1, 1, [1])]);
    assert.equal(read.classes[0]!.reading!.count, 8);
    assert.throws(() => selectPhotoHair(read), /no class hair/);
  });
});
