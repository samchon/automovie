import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "vitest";

import { loadFaceFit } from "../../src/internal/photo-runtime/face-fit/loadFaceFit";
import { verifyPhotoModelFile } from "../../src/internal/photo-runtime/photo-model/verifyPhotoModelFile";
import { faceModelSource } from "./faceModelSource";
import { prepareFaceAsset } from "./prepareFaceAsset";
import {
  type IPhotoModelNotice,
  type IPhotoModelProvision,
  type IPhotoModelSource,
  provisionPhotoModels,
} from "./provisionPhotoModels";

// FIPS 180-2, appendices B.1 and B.2: SHA-256 of a one-block and a
// two-block message.
const ABC: string = "abc";
const LONG: string = "abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq";

const SOURCES: IPhotoModelSource[] = [
  {
    folder: "graph/1",
    file: {
      name: "model.json",
      bytes: 3,
      sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    },
    url: "https://models.test/abc",
  },
  {
    folder: "",
    file: {
      name: "LICENSE.txt",
      bytes: 56,
      sha256: "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
    },
    url: "https://models.test/long",
  },
];

const NOTICE: IPhotoModelNotice = { path: "SOURCES.txt", text: "sources\n" };

/** A downloader serving fixed texts and recording each address it is asked for. */
interface IHost {
  calls: string[];
  download(url: string): Promise<ArrayBuffer>;
}

function host(texts: Record<string, string>): IHost {
  const calls: string[] = [];
  return {
    calls,
    async download(url: string): Promise<ArrayBuffer> {
      calls.push(url);
      const text: string | undefined = texts[url];
      if (text === undefined) throw new Error(`${url} answered 404`);
      return new TextEncoder().encode(text).buffer as ArrayBuffer;
    },
  };
}

/** Run with a fresh folder outside the checkout, removed afterwards. */
async function inFolder(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "photo-models-"));
  try {
    await run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function put(root: string, relative: string, text: string): void {
  const file: string = path.join(root, ...relative.split("/"));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function read(root: string, relative: string): string | null {
  const file: string = path.join(root, ...relative.split("/"));
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
}

const SERVED: Record<string, string> = {
  "https://models.test/abc": ABC,
  "https://models.test/long": LONG,
};

describe("provisionPhotoModels", () => {
  it("checks both the digest and decoder, including cached bytes", async () => {
    await inFolder(async (root: string): Promise<void> => {
      const graph: IPhotoModelSource = SOURCES[0]!;
      assert.ok("sha256" in graph.file);
      const source: IPhotoModelSource = {
        ...graph,
        file: {
          ...graph.file,
          async validate(bytes: ArrayBuffer): Promise<void> {
            assert.equal(new TextDecoder().decode(bytes), ABC);
            throw new Error("Unsupported model schema");
          },
        },
      };
      const server: IHost = host({ [source.url]: "abd" });
      const install = (): Promise<IPhotoModelProvision> =>
        provisionPhotoModels(root, [source], NOTICE, server.download, verifyPhotoModelFile);
      await assert.rejects(install(), /differs from its pin/);
      assert.equal(read(root, "graph/1/model.json"), null);
      await assert.rejects(
        provisionPhotoModels(root, [source], NOTICE, host(SERVED).download, verifyPhotoModelFile),
        /Unsupported model schema/,
      );
      assert.equal(read(root, "graph/1/model.json"), null);
      put(root, "graph/1/model.json", ABC);
      await assert.rejects(install(), /Unsupported model schema/);
      assert.equal(server.calls.length, 1);
    });
  });

  it("installs the pinned face projection offline and refuses a damaged package", async () => {
    await inFolder(async (root: string): Promise<void> => {
      const output: string = path.join(root, "public");
      const source: IPhotoModelSource = faceModelSource(root);
      const server: IHost = host({});
      await prepareFaceAsset(root);
      await provisionPhotoModels(output, [source], NOTICE, server.download, verifyPhotoModelFile);
      const model = await loadFaceFit(async (name: string): Promise<ArrayBuffer> =>
        new Uint8Array(fs.readFileSync(path.join(output, name))).buffer);
      assert.ok(model.enabled.some(Boolean));
      const file: string = path.join(root, source.file.name);
      const bytes: Buffer = fs.readFileSync(file);
      bytes[0] ^= 1;
      fs.writeFileSync(file, bytes);
      await assert.rejects(
        provisionPhotoModels(path.join(root, "fresh"), [source], NOTICE, server.download, verifyPhotoModelFile),
        /differs from its pin/,
      );
      assert.deepEqual(server.calls, []);
    });
  });

  it("refreshes the rolling file every time and rejects an invalid replacement", async () => {
    await inFolder(async root => {
      const url = "https://models.test/current";
      const source: IPhotoModelSource = {
        folder: "", url,
        file: {
          name: "current",
          async validate(bytes) {
            if (!bytes.byteLength) throw new Error("Empty model");
          },
        },
      };
      const contents = { [url]: ABC };
      const server = host(contents);
      for (const text of [ABC, LONG]) {
        contents[url] = text;
        await provisionPhotoModels(root, [source], NOTICE, server.download, verifyPhotoModelFile);
        assert.equal(read(root, "current"), text);
      }
      contents[url] = "";
      await assert.rejects(provisionPhotoModels(root, [source], NOTICE, server.download, verifyPhotoModelFile), /Empty model/);
      assert.equal(read(root, "current"), LONG);
      assert.deepEqual(server.calls, [url, url, url]);
    });
  });

  it("downloads each missing file once and keeps verified files on later runs", async () => {
    await inFolder(async (root: string): Promise<void> => {
      const server: IHost = host(SERVED);
      const first: IPhotoModelProvision = await provisionPhotoModels(
        root,
        SOURCES,
        NOTICE,
        server.download,
        verifyPhotoModelFile,
      );
      assert.deepEqual(first, { fetched: ["graph/1/model.json", "LICENSE.txt"], removed: [] });
      assert.equal(read(root, "graph/1/model.json"), ABC);
      assert.equal(read(root, "LICENSE.txt"), LONG);
      assert.equal(read(root, "SOURCES.txt"), NOTICE.text);

      const second: IPhotoModelProvision = await provisionPhotoModels(
        root,
        SOURCES,
        NOTICE,
        server.download,
        verifyPhotoModelFile,
      );
      assert.deepEqual(second, { fetched: [], removed: [] });
      assert.deepEqual(server.calls, ["https://models.test/abc", "https://models.test/long"]);
    });
  });

  it("replaces a changed file and removes files no pin names", async () => {
    await inFolder(async (root: string): Promise<void> => {
      put(root, "graph/1/model.json", "abd");
      put(root, "LICENSE.txt", LONG);
      put(root, "graph/0/model.json", ABC);
      put(root, "graph/1/extra.bin", ABC);
      const server: IHost = host(SERVED);
      const result: IPhotoModelProvision = await provisionPhotoModels(
        root,
        SOURCES,
        NOTICE,
        server.download,
        verifyPhotoModelFile,
      );
      assert.deepEqual(result, {
        fetched: ["graph/1/model.json"],
        removed: ["graph/0/model.json", "graph/1/extra.bin"],
      });
      assert.deepEqual(server.calls, ["https://models.test/abc"]);
      assert.equal(read(root, "graph/1/model.json"), ABC);
      assert.equal(fs.existsSync(path.join(root, "graph", "0")), false);
    });
  });

  it("fails without leaving an unverified file", async () => {
    const cases: Record<string, string>[] = [
      // Same length, one changed byte.
      { "https://models.test/abc": "abd" },
      // A longer body that starts with the pinned bytes.
      { "https://models.test/abc": "abcd" },
      // No answer at all.
      {},
    ];
    for (const served of cases)
      await inFolder(async (root: string): Promise<void> => {
        put(root, "graph/1/model.json", "xyz");
        const server: IHost = host(served);
        await assert.rejects(
          provisionPhotoModels(root, SOURCES, NOTICE, server.download, verifyPhotoModelFile),
          /graph\/1\/model\.json from https:\/\/models\.test\/abc differs from its pin|answered 404/,
        );
        assert.equal(read(root, "graph/1/model.json"), null);
        assert.deepEqual(server.calls, ["https://models.test/abc"]);
      });
  });
});
