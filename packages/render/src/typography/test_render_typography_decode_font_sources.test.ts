import { AutoMovieIngestFont } from "@automovie/ingest";
import type {
  IAutoMovieFont,
  IAutoMovieFontSourceEmbedded,
} from "@automovie/interface";
import { AutoMovieRenderTypography } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import { createHash } from "node:crypto";

import { rejectsError } from "../../../../tooling/test-runner/src/support/archetypes/rejectsError";
import { syntheticTrueTypeFont } from "../../../../tooling/test-runner/src/support/engine/syntheticTrueTypeFont";

/**
 * A shot's font sources decode to the decoder's records by id, and a source
 * whose bytes are not what it states is refused before any frame.
 *
 * Scenarios:
 *
 * 1. A valid embedded source and a valid asset source return records deep-equal to
 *    the decoder's own output, keyed by their ids.
 * 2. An embedded source whose digest is not the SHA-256 of its bytes is refused as
 *    a digest mismatch.
 * 3. An embedded source with a correct digest over bytes the decoder refuses (a
 *    CFF `OTTO` font) is refused with the decoder's diagnostic and the source
 *    id.
 * 4. An asset source without an asset reader, an asset whose read fails (refused
 *    naming the source, the asset and the reader's error) and a duplicate id
 *    are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Decodes embedded and asset fonts by identity and refuses digest, font, source and duplicate-ID defects before rendering.
 * @evidence contracts/development/testing.md#behavioral-verification Calls font-source decoding with embedded and asset-backed TrueType fixtures, a malformed font and separately invalid source records.
 * @evidence contracts/development/testing.md#independent-expectations Direct decoder output checks the composed ID-to-font mapping. Explicit digest, malformed data, and IO failures isolate the acquisition diagnostics.
 */
export async function test_render_typography_decode_font_sources(): Promise<void> {
  const bytes: Uint8Array = syntheticTrueTypeFont();
  function embedded(data: Uint8Array): IAutoMovieFontSourceEmbedded {
    return {
      kind: "embedded",
      id: "block",
      data: Buffer.from(data).toString("base64"),
      digest: `sha256:${createHash("sha256").update(data).digest("hex")}`,
      origin:
        "tooling/test-runner/src/support/engine/syntheticTrueTypeFont.ts#syntheticTrueTypeFont",
    };
  }
  async function readAsset(path: string): Promise<Uint8Array> {
    if (path !== "assets/fonts/licensed.ttf")
      throw new Error(`no asset ${path}`);
    return syntheticTrueTypeFont({ cmapFormat: 12 });
  }

  // 1. Both kinds decode to the decoder's records.
  const fonts: Map<string, IAutoMovieFont> =
    await AutoMovieRenderTypography.decodeFontSources({
      sources: [
        embedded(bytes),
        { kind: "asset", id: "licensed", asset: "assets/fonts/licensed.ttf" },
      ],
      readAsset,
    });
  TestValidator.equals("ids", [...fonts.keys()], ["block", "licensed"]);
  TestValidator.equals(
    "embedded record equals the decoder's",
    fonts.get("block"),
    AutoMovieIngestFont.decode(bytes),
  );
  TestValidator.equals(
    "asset record equals the decoder's",
    fonts.get("licensed"),
    AutoMovieIngestFont.decode(syntheticTrueTypeFont({ cmapFormat: 12 })),
  );

  // 2. A wrong digest.
  const other: Uint8Array = syntheticTrueTypeFont({ cmapFormat: 12 });
  TestValidator.predicate(
    "a digest that is not the bytes' refuses",
    await rejectsError(
      (): Promise<unknown> =>
        AutoMovieRenderTypography.decodeFontSources({
          sources: [{ ...embedded(bytes), digest: embedded(other).digest }],
        }),
      ["block", "not its recorded digest"],
    ),
  );

  // 3. The decoder's refusal passes through.
  const cff: Uint8Array = syntheticTrueTypeFont();
  cff.set([0x4f, 0x54, 0x54, 0x4f]);
  TestValidator.predicate(
    "a font the decoder refuses is refused with its diagnostic",
    await rejectsError(
      (): Promise<unknown> =>
        AutoMovieRenderTypography.decodeFontSources({
          sources: [embedded(cff)],
        }),
      ['Font source "block" cannot be decoded', "CFF outlines"],
    ),
  );

  // 4. Missing reader and duplicate id.
  TestValidator.predicate(
    "an asset source without a reader refuses",
    await rejectsError(
      (): Promise<unknown> =>
        AutoMovieRenderTypography.decodeFontSources({
          sources: [
            {
              kind: "asset",
              id: "licensed",
              asset: "assets/fonts/licensed.ttf",
            },
          ],
        }),
      "no asset reader",
    ),
  );
  TestValidator.predicate(
    "a failed asset read refuses naming the source and the asset",
    await rejectsError(
      (): Promise<unknown> =>
        AutoMovieRenderTypography.decodeFontSources({
          sources: [
            { kind: "asset", id: "missing", asset: "assets/fonts/gone.ttf" },
          ],
          readAsset,
        }),
      [
        'Font source "missing" cannot read asset "assets/fonts/gone.ttf"',
        "no asset assets/fonts/gone.ttf",
      ],
    ),
  );
  TestValidator.predicate(
    "a duplicate id refuses",
    await rejectsError(
      (): Promise<unknown> =>
        AutoMovieRenderTypography.decodeFontSources({
          sources: [embedded(bytes), embedded(bytes)],
        }),
      "listed twice",
    ),
  );
}
