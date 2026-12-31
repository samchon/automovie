import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import type { IAutoMovieSurfaceGraphicLayerText } from "@automovie/interface";

import { createSystemText } from "./createSystemText";

/*
 * The canvas drawing path needs a browser OffscreenCanvas with a 2D context;
 * Node has none and the unit rules forbid installing a fake global, so only the
 * findings that precede it are tested here.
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

describe("createSystemText", (): void => {
  test("refuses an empty box or line height before touching a canvas", (): void => {
    for (const [field, value] of [["width", 0], ["height", -1], ["lineHeight", 0]] as const) {
      const result: ReturnType<typeof createSystemText> =
        createSystemText(2, 1, { ...layer, [field]: value }, "$input.layer");
      assert.equal(result.success, false);
      assert.equal(result.value, null);
      assert.equal(result.errors[0]?.path, `$input.layer.${field}`);
      assert.match(result.errors[0]!.reason, /positive box and font sizes/u);
    }
  });

  test("names the text that a host without a canvas leaves out", (): void => {
    vi.stubGlobal("OffscreenCanvas", undefined);
    try {
      const result: ReturnType<typeof createSystemText> = createSystemText(2, 1, layer, "$input.layer");
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.match(result.errors[0]!.reason, /no canvas to draw it on/u);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
