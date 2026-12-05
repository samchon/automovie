import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieRenderMp4SrgbColour } from "../../delivery/AutoMovieRenderMp4SrgbColour";
import { AutoMovieRenderMp4UnityMatrix } from "../../delivery/AutoMovieRenderMp4UnityMatrix";
import { resolveProductionVideoProfile } from "./resolveProductionVideoProfile";

describe("resolveProductionVideoProfile", (): void => {
  test("carries the raster and exact rate into the one H.264-in-MP4 profile", (): void => {
    const frameRate = { numerator: 24_000, denominator: 1001 };
    assert.deepEqual(resolveProductionVideoProfile({ width: 640, height: 360, frameRate }), {
      width: 640,
      height: 360,
      frameRate,
      brands: { major: "isom", requiredCompatible: ["isom"] },
      trackMatrix: [...AutoMovieRenderMp4UnityMatrix],
      pixelAspect: "square",
      color: AutoMovieRenderMp4SrgbColour,
    });
  });

  test("returns a fresh track matrix that a caller's edit cannot share", (): void => {
    const frameRate = { numerator: 24, denominator: 1 };
    const edited = resolveProductionVideoProfile({ width: 1, height: 1, frameRate });
    edited.trackMatrix[0] = 99;
    assert.notEqual(resolveProductionVideoProfile({ width: 1, height: 1, frameRate }).trackMatrix[0], 99);
    assert.notEqual(AutoMovieRenderMp4UnityMatrix[0], 99);
  });
});
