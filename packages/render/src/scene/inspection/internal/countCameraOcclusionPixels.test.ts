import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { countCameraOcclusionPixels } from "./countCameraOcclusionPixels";

describe("occlusion raster counts", () => {
  type Input = Parameters<typeof countCameraOcclusionPixels>[0];

  function mask(count: number, covered: readonly number[]): Uint8Array {
    const bytes: Uint8Array = new Uint8Array(count * 4);
    for (let pixel: number = 0; pixel < count; pixel++) bytes[pixel * 4 + 3] = 255;
    for (const pixel of covered) bytes.fill(255, pixel * 4, pixel * 4 + 3);
    return bytes;
  }

  test("counts opaque white pixels and optionally packs occupancy across bytes", () => {
    const raster: Input = {
      bytes: mask(10, [0, 7, 8]), sampleWidth: 10, sampleHeight: 1, factor: 1, pack: false,
    };
    assert.deepEqual(countCameraOcclusionPixels(raster), { count: 3, occupancy: undefined });
    // Pixels 0 and 7 occupy the two end bits of byte 0. Pixel 8 starts byte 1.
    assert.deepEqual(countCameraOcclusionPixels({ ...raster, pack: true }), {
      count: 3, occupancy: new Uint8Array([0b10000001, 0b00000001]),
    });
  });

  test("rejects any composite coverage outside the isolated occupancy mask", () => {
    const raster: Input = {
      bytes: mask(10, [7, 8]),
      sampleWidth: 10,
      sampleHeight: 1,
      factor: 1,
      pack: false,
      isolated: new Uint8Array([129, 1]),
    };
    assert.deepEqual(countCameraOcclusionPixels(raster), { count: 2, occupancy: undefined });
    assert.equal(countCameraOcclusionPixels({ ...raster, bytes: mask(10, [9]) }), undefined);
  });

  test("counts reduced pixels and checks opacity of every native sample", () => {
    const bytes: Uint8Array = mask(8, [0, 4, 6]);
    const raster: Input = { bytes, sampleWidth: 4, sampleHeight: 2, factor: 2, pack: false };
    assert.deepEqual(countCameraOcclusionPixels(raster), { count: 2, occupancy: undefined });
    bytes[7] = 254;
    assert.equal(countCameraOcclusionPixels(raster), undefined);
  });
});
