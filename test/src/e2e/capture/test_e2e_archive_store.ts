import { AutoMovieHostInspect, AutoMovieHostPage } from "@automovie/host";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";
import { createSkinArchiveFixture } from "./createSkinArchiveFixture";

/**
 * Verify that the page server keeps the prepared results of any producer.
 *
 * The producer is invented here, and the production is an empty folder with
 * `esbuild` alone, so no package of a person takes part.
 *
 * 1. A stored archive returns bit for bit. Damaged bytes, an archive that names
 *    another producer, a write from another origin and a malformed name are
 *    refused, and the stored bytes stay.
 * 2. Another producer and another version do not see it.
 * 3. An entry prepares an archive outside the page. One that throws and one
 *    without the export store nothing.
 * 4. A second server reads what the first one stored, without preparing again.
 */
export async function test_e2e_archive_store(): Promise<void> {
  const root: string = await mkdtemp(path.join(os.tmpdir(), "automovie-archive-"));
  try {
    await writeProduction(root);
    const locate = await AutoMovieHostPage.archiveLocator(root, PRODUCER);
    const spec = { value: "integration" };
    const identity: string = `sha256:${createHash("sha256")
      .update(JSON.stringify(spec))
      .digest("hex")}`;
    const prepared: Buffer = createSkinArchiveFixture(identity, 7, "1", { producer: PRODUCER });
    const file: string = locate("v1", identity.slice("sha256:".length));
    const request = (origin: string, fields: object): Promise<Response> =>
      fetch(`${origin}/__automovie/archive/${PRODUCER}/prepare`, {
        method: "POST",
        headers: { "Sec-Fetch-Site": "same-origin", Origin: origin },
        body: JSON.stringify({ version: "v1", identity, entry: "prepare.ts", spec, ...fields }),
      });

    await serve(root, async (origin: string): Promise<void> => {
      const headers: Record<string, string> = {
        "Sec-Fetch-Site": "same-origin", Origin: origin,
      };
      const key: string = randomBytes(32).toString("hex");
      const address = (producer: string, version: string): string =>
        `${origin}/__automovie/archive/${producer}/${version}/${key}`;
      const url: string = address(PRODUCER, "v1");
      const bytes = new Uint8Array(
        createSkinArchiveFixture(`sha256:${key}`, 3, "1", { producer: PRODUCER }),
      );
      const put = async (body: Uint8Array<ArrayBuffer>, extra: Record<string, string> = {}): Promise<number> =>
        (await fetch(url, { method: "PUT", headers: { ...headers, ...extra }, body })).status;

      // 1. What is stored returns, and what is refused changes nothing.
      assert.equal((await fetch(url, { headers })).status, 204);
      assert.equal(await put(bytes), 204);
      const damaged = bytes.slice();
      damaged[damaged.length - 1] = damaged[damaged.length - 1]! ^ 1;
      assert.equal(await put(damaged), 400);
      assert.equal(await put(new Uint8Array(
        createSkinArchiveFixture(`sha256:${key}`, 3, "1", { producer: "another" }),
      )), 400);
      assert.equal(await put(bytes, { Origin: "https://example.org" }), 403);
      assert.equal((await fetch(address("Not_A_Name", "v1"), { headers })).status, 403);
      const stored: Response = await fetch(url, { headers });
      assert.equal(stored.status, 200);
      assert.deepEqual(new Uint8Array(await stored.arrayBuffer()), bytes);

      // 2. The store tells producers and versions apart.
      assert.equal((await fetch(address("another", "v1"), { headers })).status, 204);
      assert.equal((await fetch(address(PRODUCER, "v2"), { headers })).status, 204);

      // 3. Only an entry that prepares the archive stores one.
      assert.equal((await request(origin, { entry: "empty.ts" })).status, 501);
      assert.equal((await request(origin, { spec: { fail: true } })).status, 500);
      assert.equal(existsSync(file), false);
      const cold: Response = await request(origin, {});
      assert.equal(cold.status, 200);
      assert.deepEqual(await cold.json(), {
        identity, bytes: prepared.byteLength, source: "prepared",
      });
      assert.deepEqual(await readFile(file), prepared);
    });

    // 4. The next start is warm.
    await serve(root, async (origin: string): Promise<void> => {
      const warm: Response = await request(origin, {});
      assert.deepEqual(await warm.json(), {
        identity, bytes: prepared.byteLength, source: "hit",
      });
      const read: Response = await fetch(
        `${origin}/__automovie/archive/${PRODUCER}/v1/${identity.slice("sha256:".length)}`,
        { headers: { "Sec-Fetch-Site": "same-origin", Origin: origin } },
      );
      assert.equal(read.status, 200);
      assert.deepEqual(new Uint8Array(await read.arrayBuffer()), new Uint8Array(prepared));
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

/** The invented producer. The host knows no such name. */
const PRODUCER: string = "folded-paper";

/** A production with one entry that prepares and one that does not. */
async function writeProduction(root: string): Promise<void> {
  const load: NodeJS.Require = createRequire(__filename);
  await mkdir(path.join(root, "node_modules"));
  await symlink(
    path.dirname(load.resolve("esbuild/package.json")),
    path.join(root, "node_modules", "esbuild"),
    "junction",
  );
  const files: Record<string, string> = {
    "package.json": JSON.stringify({ name: "archive-production", private: true }),
    "subjects.ts": "export {};\n",
    "empty.ts": "export {};\n",
    "prepare.ts": [
      `import { createHash } from "node:crypto";`,
      `import { createSkinArchiveFixture } from ${JSON.stringify(
        path.join(__dirname, "createSkinArchiveFixture").split(path.sep).join("/"),
      )};`,
      ``,
      `export function prepareArchive(spec: { fail?: boolean }) {`,
      `  if (spec.fail) throw new Error("invented preparation failed");`,
      `  const identity = "sha256:" + createHash("sha256").update(JSON.stringify(spec)).digest("hex");`,
      `  return { identity, archive: createSkinArchiveFixture(identity, 7, "1", { producer: "${PRODUCER}" }) };`,
      `}`,
      ``,
    ].join("\n"),
  };
  for (const [name, text] of Object.entries(files))
    await writeFile(path.join(root, name), text);
}

/** Serve the production's page while the work reads it. */
async function serve(
  root: string,
  work: (origin: string) => Promise<void>,
): Promise<void> {
  const vite: { createServer(config: object): Promise<unknown> } = createRequire(
    path.join(repositoryRoot(), "packages", "host", "package.json"),
  )("vite");
  const page: AutoMovieHostInspect.IServedPage = await AutoMovieHostInspect.servePage({
    root,
    module: "subjects.ts",
    port: null,
    props: null,
    vite: {
      createServer: (config: object): Promise<unknown> =>
        vite.createServer({
          ...config,
          optimizeDeps: { noDiscovery: true, include: [] },
        }),
    },
  });
  try {
    await work(new URL(page.url).origin);
  } finally {
    await page.close();
  }
}
