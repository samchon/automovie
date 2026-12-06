import { AutoMovieEngineProductionSoundEvidenceRasters } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveProductionPngProfile } from "./resolveProductionPngProfile";

describe("resolveProductionPngProfile", (): void => {
  test("fixes an authored raster's PNG to 8-bit straight-alpha sRGB RGBA", (): void => {
    assert.deepEqual(resolveProductionPngProfile({ role: "preview", width: 640, height: 360 }), {
      version: 1,
      role: "preview",
      width: 640,
      height: 360,
      bitDepth: 8,
      color: "rgba",
      alpha: "straight",
      interlace: "none",
      colorSpace: "srgb",
      pixelAspect: "square",
      orientation: "upright",
    });
  });

  test("gives a sound-evidence picture the size its engine writer draws", (): void => {
    for (const role of ["waveform", "spectrogram"] as const) {
      const profile = resolveProductionPngProfile({ role, width: 1, height: 1 });
      assert.deepEqual([profile.width, profile.height], [
        AutoMovieEngineProductionSoundEvidenceRasters[role].width,
        AutoMovieEngineProductionSoundEvidenceRasters[role].height,
      ], role);
    }
  });

  test("refuses an authored role without a positive raster", (): void => {
    assert.throws((): unknown => resolveProductionPngProfile({ role: "preview" }), {
      message: 'PNG role "preview" requires a positive safe-integer raster.',
    });
    assert.throws((): unknown => resolveProductionPngProfile({ role: "guide-frame", width: 0, height: 4 }), {
      message: 'PNG role "guide-frame" requires a positive safe-integer raster.',
    });
  });
});
