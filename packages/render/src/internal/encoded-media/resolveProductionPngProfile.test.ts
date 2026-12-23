import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { resolveProductionPngProfile } from "./resolveProductionPngProfile";

describe("resolveProductionPngProfile", (): void => {
  test("gives an authored raster's PNG 8-bit straight-alpha sRGB RGBA when nothing else is stated", (): void => {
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

  test("gives every picture the size it was asked for, whatever it is for", (): void => {
    for (const role of ["waveform", "spectrogram", "contact-sheet"]) {
      const profile = resolveProductionPngProfile({ role, width: 1200, height: 90 });
      assert.deepEqual([profile.role, profile.width, profile.height], [role, 1200, 90]);
    }
  });

  test("takes bits, channels and colour meaning from the maker", (): void => {
    const profile = resolveProductionPngProfile({ role: "depth", width: 4, height: 4, bitDepth: 16, color: "gray", colorSpace: "data" });
    assert.deepEqual([profile.bitDepth, profile.color, profile.alpha, profile.colorSpace], [16, "gray", "none", "data"]);
    assert.equal(resolveProductionPngProfile({ role: "matte", width: 4, height: 4, color: "gray-alpha" }).alpha, "straight");
  });

  test("refuses a size without a positive edge", (): void => {
    assert.throws((): unknown => resolveProductionPngProfile({ role: "preview", width: 4, height: 0 }), {
      message: 'PNG role "preview" requires a positive safe-integer raster.',
    });
    assert.throws((): unknown => resolveProductionPngProfile({ role: "guide-frame", width: 0, height: 4 }), {
      message: 'PNG role "guide-frame" requires a positive safe-integer raster.',
    });
  });
});
