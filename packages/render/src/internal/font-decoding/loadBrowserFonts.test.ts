import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { syntheticTrueTypeFont } from "../test/engine/syntheticTrueTypeFont";
import { loadBrowserFonts } from "./loadBrowserFonts";

/*
 * The loading itself needs a browser: Node has no FontFace, and the unit rules
 * forbid installing a fake global.
 */
describe("loadBrowserFonts", (): void => {
  test("names no family on a host without a text engine", { skip: typeof FontFace !== "undefined" }, async (): Promise<void> => {
    const owned: { dispose(): void }[] = [];
    const { families, errors } = await loadBrowserFonts({
      ids: new Set(["f"]),
      files: new Map([["f", syntheticTrueTypeFont()]]),
      sources: [{ kind: "asset", id: "f", asset: "f.ttf" }],
      owned,
    });
    assert.deepEqual([families.size, errors, owned], [0, [], []]);
  });
});
