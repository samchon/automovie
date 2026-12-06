import type { IAutoMovieFontSource } from "@automovie/interface";

import { syntheticTrueTypeFont } from "../../../../../tooling/test-runner/src/support/engine/syntheticTrueTypeFont";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { decodeFontSources } from "./decodeFontSources";

/** "abc": base64 `YWJj`, SHA-256 from FIPS 180-2 Appendix B.1. */
const ABC_DIGEST: string =
  "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

function embedded(id: string, data: string, digest: string = ABC_DIGEST): IAutoMovieFontSource {
  return { kind: "embedded", id, data, digest, origin: "unit" };
}

describe("decodeFontSources", (): void => {
  test("resolves an empty list to an empty map", async (): Promise<void> => {
    assert.equal((await decodeFontSources({ sources: [] })).size, 0);
  });

  test("decodes asset bytes by source id in list order", async (): Promise<void> => {
    const reads: string[] = [];
    const fonts = await decodeFontSources({
      sources: [
        { kind: "asset", id: "second", asset: "b.ttf" },
        { kind: "asset", id: "first", asset: "a.ttf" },
      ],
      readAsset: async (path: string): Promise<Uint8Array> => {
        reads.push(path);
        return syntheticTrueTypeFont();
      },
    });
    assert.deepEqual(reads, ["b.ttf", "a.ttf"]);
    assert.deepEqual([...fonts.keys()], ["second", "first"]);
  });

  test("refuses a source id listed twice without reading the repeat", async (): Promise<void> => {
    const reads: string[] = [];
    await assert.rejects(
      decodeFontSources({
        sources: [
          { kind: "asset", id: "f", asset: "a.ttf" },
          { kind: "asset", id: "f", asset: "b.ttf" },
        ],
        readAsset: async (path: string): Promise<Uint8Array> => {
          reads.push(path);
          return syntheticTrueTypeFont();
        },
      }),
      /Font source "f" is listed twice/,
    );
    assert.deepEqual(reads, ["a.ttf"]);
  });

  test("refuses empty, unpadded and non-alphabet base64", async (): Promise<void> => {
    for (const data of ["", "YWJ", "YWI=x", "YW-j", "YWJjZA"])
      await assert.rejects(
        decodeFontSources({ sources: [embedded("f", data)] }),
        /data is not padded standard base64/,
        JSON.stringify(data),
      );
  });

  test("checks the recorded digest before decoding the bytes", async (): Promise<void> => {
    await assert.rejects(
      decodeFontSources({ sources: [embedded("f", "YWJj", "sha256:00")] }),
      new RegExp(`bytes hash to ${ABC_DIGEST}, not its recorded digest sha256:00`),
    );
    // With the right digest the bytes reach the font decoder, which refuses "abc".
    await assert.rejects(
      decodeFontSources({ sources: [embedded("f", "YWJj")] }),
      /Font source "f" cannot be decoded: /,
    );
  });

  test("names the asset and keeps the reader's error as the cause", async (): Promise<void> => {
    const cause: Error = new Error("missing ledger entry");
    await assert.rejects(
      decodeFontSources({ sources: [{ kind: "asset", id: "g", asset: "fonts/g.otf" }] }),
      /Font source "g" names asset "fonts\/g.otf" but no asset reader was supplied/,
    );
    await assert.rejects(
      decodeFontSources({
        sources: [{ kind: "asset", id: "g", asset: "fonts/g.otf" }],
        readAsset: async (): Promise<Uint8Array> => {
          throw cause;
        },
      }),
      (error: unknown): boolean =>
        error instanceof Error &&
        error.message === 'Font source "g" cannot read asset "fonts/g.otf": missing ledger entry' &&
        error.cause === cause,
    );
  });
});
