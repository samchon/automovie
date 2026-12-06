import type {
  IAutoMovieProductionPngPicture,
  IAutoMovieProductionPngProfile,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertProductionPngPicture } from "./assertProductionPngPicture";

/** A 64 × 32 preview profile. */
const PROFILE: IAutoMovieProductionPngProfile = {
  version: 1,
  role: "preview",
  width: 64,
  height: 32,
  bitDepth: 8,
  color: "rgba",
  alpha: "straight",
  interlace: "none",
  colorSpace: "srgb",
  pixelAspect: "square",
  orientation: "upright",
};

/** A picture that meets the profile. */
const PICTURE: IAutoMovieProductionPngPicture = {
  width: 64,
  height: 32,
  bitDepth: 8,
  color: "rgba",
  alpha: "straight",
  interlace: "none",
  colorSpace: "srgb",
  pixelAspect: { kind: "square" },
  orientation: "upright",
};

describe("assertProductionPngPicture", (): void => {
  test("accepts a picture that meets the profile, square or explicitly square in pixels", (): void => {
    assertProductionPngPicture({ profile: PROFILE, actual: PICTURE });
    assertProductionPngPicture({ profile: PROFILE, actual: { ...PICTURE, pixelAspect: { kind: "explicit", x: 3_780, y: 3_780, unit: 1 } } });
  });

  test("names the first field that differs, in the profile's order", (): void => {
    const cases: [picture: IAutoMovieProductionPngPicture, message: string][] = [
      [{ ...PICTURE, width: 63 }, "width: expected 64, observed 63"],
      [{ ...PICTURE, height: 31, width: 63 }, "width: expected 64, observed 63"],
      [{ ...PICTURE, height: 31 }, "height: expected 32, observed 31"],
      [{ ...PICTURE, bitDepth: 16 }, "bitDepth: expected 8, observed 16"],
      [{ ...PICTURE, color: "rgb" }, "color: expected rgba, observed rgb"],
      [{ ...PICTURE, alpha: "none" }, "alpha: expected straight, observed none"],
      [{ ...PICTURE, interlace: "adam7" }, "interlace: expected none, observed adam7"],
      [{ ...PICTURE, colorSpace: "gamma" }, "colorSpace: expected srgb, observed gamma"],
      [{ ...PICTURE, orientation: "metadata-present" }, "orientation: expected upright, observed metadata-present"],
      [{ ...PICTURE, pixelAspect: { kind: "explicit", x: 2, y: 1, unit: 0 } }, "pixelAspect: expected square, observed 2:1"],
    ];
    for (const [actual, message] of cases)
      assert.throws(
        (): void => assertProductionPngPicture({ profile: PROFILE, actual }),
        { message: `PNG preview profile mismatch at ${message}.` },
      );
  });
});
