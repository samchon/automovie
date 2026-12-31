import type { IAutoMovieAssetLedger } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { createProjectAssetReader } from "./createProjectAssetReader";

const digestOf = (digit: string): string => `sha256:${digit.repeat(64)}`;

function ledgerOf(...records: readonly (readonly [path: string, digit: string])[]): IAutoMovieAssetLedger {
  return {
    production: "film",
    assets: records.map(([path, digit]) => ({ path, digest: digestOf(digit), uses: [] })),
  };
}

/** Run with a page server that gives `answer`, and return the addresses it was asked for. */
async function withServer(answer: () => Response, run: () => Promise<void>): Promise<URL[]> {
  const asked: URL[] = [];
  const server = vi.spyOn(globalThis, "fetch").mockImplementation(async (input): Promise<Response> => {
    asked.push(new URL(String(input), "http://127.0.0.1"));
    return answer();
  });
  try {
    await run();
  } finally {
    server.mockRestore();
  }
  return asked;
}

describe("createProjectAssetReader", (): void => {
  test("asks for a recorded file with the digest of its last record and gives its bytes", async (): Promise<void> => {
    const asset: string = "fonts/a & b=c #1.ttf";
    const bytes: Uint8Array<ArrayBuffer> = Uint8Array.of(0, 1, 0, 0, 255);
    const read = createProjectAssetReader(ledgerOf([asset, "1"], ["images/b.png", "2"], [asset, "3"]));
    const asked: URL[] = await withServer(() => new Response(bytes), async (): Promise<void> => {
      assert.deepEqual(await read(asset), bytes);
      assert.deepEqual(await read("images/b.png"), bytes);
    });
    assert.deepEqual(
      asked.map(({ pathname, searchParams, hash }) => [pathname, [...searchParams], hash]),
      [
        ["/__automovie/asset", [["asset", asset], ["digest", digestOf("3")]], ""],
        ["/__automovie/asset", [["asset", "images/b.png"], ["digest", digestOf("2")]], ""],
      ],
    );
  });

  test("never asks for a file without a record", async (): Promise<void> => {
    const asked: URL[] = await withServer(() => new Response("bytes"), async (): Promise<void> => {
      for (const ledger of [undefined, ledgerOf(), ledgerOf(["fonts/b.ttf", "1"])])
        await assert.rejects(createProjectAssetReader(ledger)("fonts/a.ttf"), /No asset record of the sequence/u);
    });
    assert.deepEqual(asked, []);
  });

  test("tells what each refusal of the page server means, and reads the file once it is given", async (): Promise<void> => {
    const read = createProjectAssetReader(ledgerOf(["fonts/a.ttf", "1"]));
    for (const [status, reason] of [
      [403, /`automovie\.layout\.assets`/u],
      [404, /no such file/u],
      [409, /other bytes than its asset record/u],
      [500, /cannot read this file or the module/u],
      [503, /answers 503/u],
    ] as const)
      await withServer(() => new Response("not the file", { status }), () => assert.rejects(read("fonts/a.ttf"), reason));
    // A refusal is not kept, so a restored file is read by the same reader.
    await withServer(() => new Response(Uint8Array.of(7)), async (): Promise<void> => {
      assert.deepEqual(await read("fonts/a.ttf"), Uint8Array.of(7));
    });
  });
});
