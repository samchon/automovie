import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieRenderTypography } from "../index";
import { syntheticTrueTypeFont } from "../internal/test/engine/syntheticTrueTypeFont";

test("separates embedded and ledger fonts and retains ordered source failures", async () => {
  const bytes = syntheticTrueTypeFont({ cmapFormat: 12 }).slice();
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  const embedded = {
    kind: "embedded",
    id: "title",
    data: Buffer.from(bytes).toString("base64"),
    digest: "sha256:" + Buffer.from(hash).toString("hex"),
    origin: "generated",
  } as const;
  const reads: string[] = [];
  const missing = new Error("no ledger entry");
  const decoded = await AutoMovieRenderTypography.decodeFontSources({
    sources: [
      { kind: "asset", id: "body", asset: "fonts/a.ttf" },
      { kind: "asset", id: "missing", asset: "fonts/missing.ttf" },
      { kind: "asset", id: "body", asset: "never.ttf" },
      { ...embedded, id: "corrupt", digest: "sha256:00" },
      embedded,
    ],
    readAsset: async (path) => {
      reads.push(path);
      if (path === "fonts/missing.ttf") throw missing;
      return syntheticTrueTypeFont({ cmapFormat: 4 });
    },
  });
  assert(!decoded.success && decoded.value !== null);
  assert.deepEqual(reads, ["fonts/a.ttf", "fonts/missing.ttf"]);
  assert.deepEqual(decoded.errors.map(({ path }) => path), [
    "$input.sources[1].asset", "$input.sources[2].id", "$input.sources[3].digest",
  ]);
  const error = decoded.errors[0]!.value;
  assert(error instanceof Error && error.cause === missing);
  assert.deepEqual([...decoded.value.keys()], ["body", "title"]);
  const body = decoded.value.get("body")!;
  const title = decoded.value.get("title")!;
  assert.equal(body.unitsPerEm, 1000);
  assert.equal(body.glyphs.length, 6);
  assert.deepEqual(body.glyphs, title.glyphs);
  body.glyphs.pop();
  assert.equal(title.glyphs.length, 6);
});

test("reads a fresh font after a reader fault and never invents missing glyphs", async () => {
  const sources = [{ kind: "asset", id: "caption", asset: "字幕/mono.ttf" }] as const;
  const unread = await AutoMovieRenderTypography.decodeFontSources({ sources });
  assert(!unread.success);
  assert.equal(unread.value, null);
  assert.match(unread.errors[0]!.reason, /no asset reader/);
  const read = await AutoMovieRenderTypography.decodeFontSources({
    sources,
    readAsset: async (path) => {
      assert.equal(path, sources[0].asset);
      return syntheticTrueTypeFont({ omit: "name" });
    },
  });
  assert(read.success);
  assert.equal(read.value.get("caption")!.names.family, null);
  assert.equal(read.value.get("caption")!.ascender, 800);
});
