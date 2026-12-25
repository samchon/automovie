import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { isDeepPixelFormat } from "./isDeepPixelFormat";

describe("isDeepPixelFormat", (): void => {
  test("recognizes planar >8-bit and 16-bit packed formats as deep", (): void => {
    for (const format of [
      "yuv420p9le",
      "yuv420p10le",
      "yuv422p10be",
      "yuv420p12le",
      "yuva444p10le",
      "gbrp16le",
      "gbrap16le",
      "rgb48le",
      "rgb48be",
      "rgba64le",
      "rgba64be",
      "ayuv64le",
    ])
      assert.equal(isDeepPixelFormat(format), true, format);
  });

  test("treats 8-bit formats as non-deep", (): void => {
    for (const format of [
      "yuv420p",
      "yuv444p",
      "yuva444p",
      "rgba",
      "bgra",
      "rgb24",
    ])
      assert.equal(isDeepPixelFormat(format), false, format);
  });
});
