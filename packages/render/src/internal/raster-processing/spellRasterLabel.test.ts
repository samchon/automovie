import assert from "node:assert/strict";
import { test } from "vitest";

import { RASTER_LABEL_FONT } from "./RASTER_LABEL_FONT";
import { spellRasterLabel } from "./spellRasterLabel";

test("spells what the font lacks, one bracket for each character a reader sees", (): void => {
  for (const [text, spelled] of [
    ["Shot 3 @ 24/s", "shot 3 @ 24/s"],
    ["\u{d55c}a", "[d55c]a"],
    ["\u{e9}", "[e9]"],
    ["e\u{301}", "[65-301]"],
    ["\u{1f468}\u{1f3fb}", "[1f468-1f3fb]"],
    ["\u{645}", "[645]"],
  ] as const) {
    assert.equal(spellRasterLabel(text, RASTER_LABEL_FONT), spelled);
    assert.equal(spellRasterLabel(spelled, RASTER_LABEL_FONT), spelled);
  }
});
