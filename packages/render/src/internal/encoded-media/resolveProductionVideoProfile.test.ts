import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveProductionVideoProfile } from "./resolveProductionVideoProfile";

describe("resolveProductionVideoProfile", (): void => {
  test("carries the raster and exact rate into the one H.264-in-MP4 profile", (): void => {
    const frameRate = { numerator: 24_000, denominator: 1001 };
    assert.deepEqual(resolveProductionVideoProfile({ width: 640, height: 360, frameRate }), {
      width: 640,
      height: 360,
      frameRate,
      brands: { major: "isom", requiredCompatible: ["isom"] },
      // ISO/IEC 14496-12 tkhd unity matrix: 1.0 in 16.16 on the diagonal, w = 1.0 in 2.30.
      trackMatrix: [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000],
      pixelAspect: "square",
      // ITU-T H.273: BT.709 primaries (1), IEC 61966-2-1 transfer (13), BT.709 matrix (1).
      color: { primaries: 1, transfer: 13, matrix: 1, fullRange: true },
    });
  });

  test("returns a fresh track matrix that a caller's edit cannot share", (): void => {
    const frameRate = { numerator: 24, denominator: 1 };
    const edited = resolveProductionVideoProfile({ width: 1, height: 1, frameRate });
    edited.trackMatrix[0] = 99;
    assert.equal(resolveProductionVideoProfile({ width: 1, height: 1, frameRate }).trackMatrix[0], 0x10000);
  });
});
