import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { syntheticTrueTypeFont } from "../test/engine/syntheticTrueTypeFont";
import { loadBrowserFonts } from "./loadBrowserFonts";

/*
 * The loading itself needs a browser: Node has no FontFace, and the unit rules
 * forbid installing a fake global.
 */
describe("loadBrowserFonts", (): void => {
  test("publishes failures in request order when the first font finishes last", async () => {
    const owned: { dispose(): void }[] = [];
    let disposed: number = 0;
    let release!: () => void;
    const gate: Promise<void> = new Promise((resolve) => {
      release = resolve;
    });
    const ids = ["a", "b", "c"];
    const { families, errors } = await loadBrowserFonts({
      ids: new Set([...ids, "missing"]),
      files: new Map(ids.map((id, i) => [id, Uint8Array.of(i)])),
      sources: ids.map((id) => ({ kind: "asset", id, asset: id + ".ttf" })),
      owned,
      load: async (_, bytes) => {
        if (bytes[0] === 0) await gate;
        if (bytes[0] === 1) return { dispose: (): void => { ++disposed; } };
        if (bytes[0] === 2) release();
        throw new Error("Refused");
      },
    });
    assert.deepEqual([...families.keys()], ["b"]);
    assert.deepEqual(errors.map(({ path }) => path), ["$input.shot.fonts[0]", "$input.shot.fonts[2]"]);
    assert.equal(owned.length, 1);
    owned[0]!.dispose();
    assert.equal(disposed, 1);
  });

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
