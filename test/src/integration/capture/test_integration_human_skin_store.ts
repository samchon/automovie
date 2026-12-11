import { AutoMovieCliInspect, type AutoMovieCliInspectTypes } from "automovie";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile, rm, truncate } from "node:fs/promises";
import { createRequire } from "node:module";
import * as path from "node:path";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";

/**
 * Verify the archive store through the Human package's Vite server. The
 * host transports opaque bytes. The skin owns the format and integrity.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Exercises misses, publication, recovery, version isolation and refused requests.
 * @evidence contracts/development/testing.md#behavioral-verification Opens the CLI Inspector host and uses HTTP and the actual cache directory.
 * @evidence contracts/development/testing.md#independent-expectations An independent filesystem read and a fresh request must return the submitted bytes. Another version or origin cannot replace them.
 */
export async function test_integration_human_skin_store(): Promise<void> {
  const root: string = path.join(repositoryRoot(), "packages", "human");
  const load: NodeJS.Require = createRequire(path.join(root, "package.json"));
  const vite: { createServer(config: object): Promise<unknown> } = load("vite");
  const key: string = randomBytes(32).toString("hex");
  const file: string = path.join(root, "node_modules", ".cache", "automovie", "human-skin", "v1", key);
  const page: AutoMovieCliInspectTypes.ServedPage = await AutoMovieCliInspect.servePage({
    root,
    module: "src/executable/subjects.ts",
    port: null,
    props: null,
    // This HTTP client never loads index.html or any browser modules.
    vite: {
      createServer: (config: object): Promise<unknown> =>
        vite.createServer({ ...config, optimizeDeps: { noDiscovery: true, include: [] } }),
    },
  });
  try {
    const headers: Record<string, string> = {
      "Sec-Fetch-Site": "same-origin",
      Origin: new URL(page.url).origin,
    };
    const url: string = `${page.url}__automovie/human-skin/v1/${key}`;
    assert.equal((await fetch(url, { headers })).status, 204);
    const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(randomBytes(128));
    const put: RequestInit = { method: "PUT", headers, body: bytes };
    assert.equal((await fetch(url, put)).status, 204);
    assert.deepEqual(new Uint8Array(await readFile(file)), bytes);
    assert.equal((await fetch(url.replace("/v1/", "/v2/"), { headers })).status, 204);
    assert.equal((await fetch(url, {
      ...put,
      headers: { ...headers, Origin: "https://example.org" },
      body: new Uint8Array(128),
    })).status, 403);
    assert.equal((await fetch(url + ".invalid", put)).status, 403);
    assert.equal((await fetch(url, { ...put, body: new Uint8Array(39) })).status, 413);
    const hit: Response = await fetch(url, { headers });
    assert.equal(hit.status, 200);
    assert.deepEqual(new Uint8Array(await hit.arrayBuffer()), bytes);
    // Extend the file by its length alone, without sending a GiB over HTTP.
    await truncate(file, 1024 ** 3 + 1);
    const invalid: Response = await fetch(url, { headers });
    assert.equal(invalid.status, 204);
    assert.equal(invalid.headers.get("X-AutoMovie-Skin-Refusal"), "size");
    bytes[0] = bytes[0]! ^ 1;
    assert.equal((await fetch(url, put)).status, 204);
    assert.deepEqual(new Uint8Array(await readFile(file)), bytes);
    const recovered: Response = await fetch(url, { headers });
    assert.equal(recovered.status, 200);
    assert.deepEqual(new Uint8Array(await recovered.arrayBuffer()), bytes);
  } finally {
    try {
      await page.close();
    } finally {
      await rm(file, { force: true });
    }
  }
}
