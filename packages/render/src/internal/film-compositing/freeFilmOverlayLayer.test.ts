import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { freeFilmOverlayLayer } from "./freeFilmOverlayLayer";

describe("freeFilmOverlayLayer", (): void => {
  test("takes the highest layer that is not in use", (): void => {
    assert.equal(freeFilmOverlayLayer((1 << 31) | (1 << 30) | (1 << 29)), 1 << 28);
  });

  test("returns the sign bit when layer 31 is free", (): void => {
    assert.equal(freeFilmOverlayLayer(1), 1 << 31);
  });

  test("refuses when every layer is taken", (): void => {
    assert.throws(
      () => freeFilmOverlayLayer(-1),
      /^Error: The film response stage needs one renderer layer that no object uses to draw display overlays$/,
    );
  });
});
