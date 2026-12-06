import type { IAutoMovieSurfaceGraphicLayerText } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSystemTextTexture } from "./createSystemTextTexture";

/*
 * The canvas drawing path needs a browser OffscreenCanvas with a 2D context;
 * Node has none and the unit rules forbid installing a fake global, so only the
 * refusals that precede it are tested here.
 */
const layer: IAutoMovieSurfaceGraphicLayerText = {
  kind: "text",
  text: "Open",
  size: 0.125,
  x: 0,
  y: 0,
  width: 0.5,
  height: 0.5,
  color: { r: 1, g: 1, b: 1, a: null, hex: null },
};

describe("createSystemTextTexture", (): void => {
  test("refuses an empty box or line height before touching a canvas", (): void => {
    for (const refused of [{ ...layer, width: 0 }, { ...layer, height: -1 }, { ...layer, lineHeight: 0 }])
      assert.throws((): unknown => createSystemTextTexture(2, 1, refused), /positive, bounded box and font sizes/u);
  });

  test("refuses a box past the bounded raster", (): void => {
    // 96 px per em of 0.125 m: a 2^20-pixel edge is 2^20 · 0.125 / 96 m.
    assert.throws((): unknown => createSystemTextTexture(2 ** 20, 1, { ...layer, width: 1 }), /positive, bounded/u);
  });

  test("refuses a host without OffscreenCanvas", { skip: typeof OffscreenCanvas !== "undefined" }, (): void => {
    assert.throws((): unknown => createSystemTextTexture(2, 1, layer), /requires a browser with OffscreenCanvas/u);
  });
});
