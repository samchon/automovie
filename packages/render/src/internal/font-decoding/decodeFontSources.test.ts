import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFontSource } from "@automovie/interface";

import { syntheticTrueTypeFont } from "../test/engine/syntheticTrueTypeFont";
import { decodeFontSources } from "./decodeFontSources";

/** "abc": base64 `YWJj`, SHA-256 from FIPS 180-2 Appendix B.1. */
const ABC_DIGEST: string =
  "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

function embedded(id: string, data: string, digest: string = ABC_DIGEST): IAutoMovieFontSource {
  return { kind: "embedded", id, data, digest, origin: "unit" };
}

async function refused(
  input: Parameters<typeof decodeFontSources>[0],
  reason: RegExp,
  message?: string,
): Promise<Extract<Awaited<ReturnType<typeof decodeFontSources>>, { success: false }>> {
  const decoded: Awaited<ReturnType<typeof decodeFontSources>> = await decodeFontSources(input);
  assert.equal(decoded.success, false);
  assert.match(decoded.errors[0]!.reason, reason, message);
  return decoded;
}

describe("decodeFontSources", (): void => {
  test("resolves an empty list to an empty map", async (): Promise<void> => {
    const decoded = await decodeFontSources({ sources: [] });
    assert(decoded.success);
    assert.equal(decoded.value.size, 0);
  });

  test("decodes asset bytes by source id in list order", async (): Promise<void> => {
    const reads: string[] = [];
    const decoded = await decodeFontSources({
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
    assert(decoded.success);
    assert.deepEqual([...decoded.value.keys()], ["second", "first"]);
  });

  test("keeps a font that was read around a broken part, and names the part", async (): Promise<void> => {
    const bytes: Uint8Array = syntheticTrueTypeFont().slice();
    const view: DataView = new DataView(bytes.buffer);
    // The last table of the file states 64 bytes more than there are.
    const records: number[] = Array.from({ length: view.getUint16(4) }, (_, index): number => 12 + 16 * index);
    const last: number = records.reduce((a, b): number => view.getUint32(a + 8) > view.getUint32(b + 8) ? a : b);
    view.setUint32(last + 12, bytes.length - view.getUint32(last + 8) + 64);
    const result = await refused(
      { sources: [{ kind: "asset", id: "f", asset: "f.ttf" }], readAsset: async (): Promise<Uint8Array> => bytes },
      /^Font source "f", .{4}: The table takes /u,
    );
    assert.deepEqual([...(result.value?.keys() ?? [])], ["f"]);
  });

  test("refuses a source id listed twice without reading the repeat", async (): Promise<void> => {
    const reads: string[] = [];
    const result = await refused(
      {
        sources: [
          { kind: "asset", id: "f", asset: "a.ttf" },
          { kind: "asset", id: "f", asset: "b.ttf" },
        ],
        readAsset: async (path: string): Promise<Uint8Array> => {
          reads.push(path);
          return syntheticTrueTypeFont();
        },
      },
      /Font source "f" is listed twice/,
    );
    assert.deepEqual(reads, ["a.ttf"]);
    assert.deepEqual([...(result.value?.keys() ?? [])], ["f"]);
  });

  test("refuses empty, unpadded and non-alphabet base64", async (): Promise<void> => {
    for (const data of ["", "YWJ", "YWI=x", "YW-j", "YWJjZA"])
      await refused(
        { sources: [embedded("f", data)] },
        /data is not padded standard base64/,
        JSON.stringify(data),
      );
  });

  test("checks the recorded digest before decoding the bytes", async (): Promise<void> => {
    await refused(
      { sources: [embedded("f", "YWJj", "sha256:00")] },
      new RegExp(`bytes hash to ${ABC_DIGEST}, not its recorded digest sha256:00`),
    );
    // With the right digest the bytes reach the font decoder, which refuses "abc".
    await refused(
      { sources: [embedded("f", "YWJj")] },
      /Font source "f" cannot be decoded: /,
    );
  });

  test("names the asset and keeps the reader's error as the cause", async (): Promise<void> => {
    const cause: Error = new Error("missing ledger entry");
    await refused(
      { sources: [{ kind: "asset", id: "g", asset: "fonts/g.otf" }] },
      /Font source "g" names asset "fonts\/g.otf" but no asset reader was supplied/,
    );
    const result = await refused(
      {
        sources: [{ kind: "asset", id: "g", asset: "fonts/g.otf" }],
        readAsset: async (): Promise<Uint8Array> => {
          throw cause;
        },
      },
      /Font source "g" cannot read asset "fonts\/g\.otf": missing ledger entry/u,
    );
    const error: unknown = result.errors[0]?.value;
    assert(error instanceof Error);
    assert.equal(error.cause, cause);
  });
});
