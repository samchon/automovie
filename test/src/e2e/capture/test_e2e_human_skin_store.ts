import { AutoMovieHostInspect } from "@automovie/host";
import { build } from "esbuild";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, truncate, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import {
  chromium,
  type Browser,
  type Page,
  type Request,
  type Route,
} from "playwright";

import { createSkinArchiveFixture } from "../../../../packages/host/src/internal/test/skin/createSkinArchiveFixture";
import { repositoryRoot } from "../../internal/evidence/repositoryRoot";

/**
 * Verify archive integrity and atomic replacement through the Human Vite server.
 */
export async function test_e2e_human_skin_store(): Promise<void> {
  const root: string = path.join(repositoryRoot(), "packages", "human");
  const load: NodeJS.Require = createRequire(path.join(root, "package.json"));
  const vite: { createServer(config: object): Promise<unknown> } = load("vite");
  const key: string = randomBytes(32).toString("hex");
  const file: string = path.join(
    root,
    "node_modules",
    ".cache",
    "automovie",
    "human-skin",
    "v1",
    key,
  );
  const page: AutoMovieHostInspect.IServedPage =
    await AutoMovieHostInspect.servePage({
      root,
      module: "src/executable/subjects.ts",
      port: null,
      props: null,
      // The test bundles only the capture loader and a small skin.
      vite: {
        createServer: (config: object): Promise<unknown> =>
          vite.createServer({
            ...config,
            optimizeDeps: { noDiscovery: true, include: [] },
          }),
      },
    });
  try {
    const headers: Record<string, string> = {
      "Sec-Fetch-Site": "same-origin",
      Origin: new URL(page.url).origin,
    };
    // The middleware routes live on the server root, not under the page's
    // entry document.
    const base: string = new URL(page.url).origin;
    const url: string = `${base}/__automovie/human-skin/v1/${key}`;
    assert.equal((await fetch(url, { headers })).status, 204);
    const bytes = new Uint8Array(createSkinArchiveFixture(`sha256:${key}`));
    const put: RequestInit = { method: "PUT", headers, body: bytes };
    assert.equal((await fetch(url, put)).status, 204);
    assert.deepEqual(new Uint8Array(await readFile(file)), bytes);
    const damaged = bytes.slice();
    damaged[damaged.length - 1] = damaged[damaged.length - 1]! ^ 1;
    assert.equal((await fetch(url, { ...put, body: damaged })).status, 400);
    assert.deepEqual(new Uint8Array(await readFile(file)), bytes);
    assert.equal(
      (await fetch(url.replace("/v1/", "/v2/"), { headers })).status,
      204,
    );
    assert.equal(
      (
        await fetch(url, {
          ...put,
          headers: { ...headers, Origin: "https://example.org" },
          body: new Uint8Array(128),
        })
      ).status,
      403,
    );
    assert.equal((await fetch(url + ".invalid", put)).status, 403);
    assert.equal(
      (await fetch(url, { ...put, body: new Uint8Array(39) })).status,
      413,
    );
    const hit: Response = await fetch(url, { headers });
    assert.equal(hit.status, 200);
    assert.deepEqual(new Uint8Array(await hit.arrayBuffer()), bytes);
    // Extend the file by its length alone, without sending a GiB over HTTP.
    await truncate(file, 1024 * 1024 * 1024 + 1);
    const invalid: Response = await fetch(url, { headers });
    assert.equal(invalid.status, 204);
    assert.equal(invalid.headers.get("X-AutoMovie-Skin-Refusal"), "size");
    bytes.set(createSkinArchiveFixture(`sha256:${key}`, 8));
    assert.equal((await fetch(url, put)).status, 204);
    assert.deepEqual(new Uint8Array(await readFile(file)), bytes);
    const recovered: Response = await fetch(url, { headers });
    assert.equal(recovered.status, 200);
    assert.deepEqual(new Uint8Array(await recovered.arrayBuffer()), bytes);
    // Cold preparation is a write, so it carries the PUT guards. In packages/human,
    // esbuild resolves transitively through vite, so an entry without a prepare
    // export answers 501 and stores nothing; an isolated production with neither
    // esbuild nor vite also answers 501 cleanly.
    const prepareUrl: string = `${base}/__automovie/human-skin/prepare`;
    const spec = { subject: "integration", resolution: 1 };
    const identity: string = `sha256:${createHash("sha256")
      .update(JSON.stringify(spec))
      .digest("hex")}`;
    const postPrepare = (
      fields: Record<string, unknown>,
      extra?: Record<string, string>,
    ): Promise<Response> =>
      fetch(prepareUrl, {
        method: "POST",
        headers: { ...headers, ...extra },
        body: JSON.stringify({
          version: "v1",
          identity,
          entry: "src/executable/subjects.ts",
          spec,
          ...fields,
        }),
      });
    assert.equal(
      (
        await fetch(prepareUrl, {
          method: "POST",
          headers: { "Sec-Fetch-Site": "same-origin" },
          body: "{}",
        })
      ).status,
      403,
    );
    assert.equal((await fetch(prepareUrl, { headers })).status, 405);
    assert.equal((await postPrepare({ version: "v0" })).status, 400);
    assert.equal(
      (await postPrepare({ identity: `sha256:${"z".repeat(64)}` })).status,
      400,
    );
    assert.equal((await postPrepare({ entry: "../escape.ts" })).status, 400);
    const missingExport: Response = await postPrepare({});
    assert.equal(missingExport.status, 501);
    assert.equal(typeof (await missingExport.json()).error, "string");
    assert.equal(
      (
        await fetch(`${base}/__automovie/human-skin/v1/${identity.slice(7)}`, {
          headers,
        })
      ).status,
      204,
    );
    // An isolated production root with neither esbuild nor vite refuses cleanly.
    const bareRoot: string = await mkdtemp(
      path.join(os.tmpdir(), "automovie-skin-bare-"),
    );
    try {
      await writeFile(
        path.join(bareRoot, "package.json"),
        JSON.stringify({ name: "bare-skin-production", private: true }),
      );
      await writeFile(path.join(bareRoot, "subjects.ts"), "export {};\n");
      const barePage: AutoMovieHostInspect.IServedPage =
        await AutoMovieHostInspect.servePage({
          root: bareRoot,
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
        const bareOrigin: string = new URL(barePage.url).origin;
        const bareRefused: Response = await fetch(
          `${bareOrigin}/__automovie/human-skin/prepare`,
          {
            method: "POST",
            headers: {
              "Sec-Fetch-Site": "same-origin",
              Origin: bareOrigin,
            },
            body: JSON.stringify({
              version: "v1",
              identity,
              entry: "subjects.ts",
              spec,
            }),
          },
        );
        assert.equal(bareRefused.status, 501);
        assert.equal(typeof (await bareRefused.json()).error, "string");
      } finally {
        await barePage.close();
      }
    } finally {
      await rm(bareRoot, { recursive: true, force: true });
    }
    // End to end through a host whose production installs esbuild, the host
    // package stands in as the production and its synthetic fixture as the
    // preparation entry: a spawned node child bundles and executes the entry
    // outside Chromium, the host verifies and publishes the archive, and
    // independent preparations of one input are bit-identical.
    const hostRoot: string = path.join(repositoryRoot(), "packages", "host");
    const childVersions: readonly string[] = ["v999999998", "v999999999"];
    const childStore = (version: string): string =>
      path.join(
        hostRoot,
        "node_modules",
        ".cache",
        "automovie",
        "human-skin",
        version,
        identity.slice(7),
      );
    const childPage: AutoMovieHostInspect.IServedPage =
      await AutoMovieHostInspect.servePage({
        root: hostRoot,
        module: "src/index.ts",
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
      const childHeaders: Record<string, string> = {
        "Sec-Fetch-Site": "same-origin",
        Origin: new URL(childPage.url).origin,
      };
      const entry: string = path.relative(
        hostRoot,
        path.join(
          hostRoot,
          "src",
          "internal",
          "test",
          "skin",
          "prepareHumanSkinFixture.ts",
        ),
      );
      const omit: string = path.relative(
        hostRoot,
        path.join(
          hostRoot,
          "src",
          "internal",
          "test",
          "skin",
          "omitHumanSkinFixture.ts",
        ),
      );
      const expected: Buffer = createSkinArchiveFixture(
        identity,
        7,
        childVersions[1]!.slice(1),
      );
      const childBase: string = new URL(childPage.url).origin;
      const childPrepareUrl: string = `${childBase}/__automovie/human-skin/prepare`;
      const childPost = (fields: Record<string, unknown>): Promise<Response> =>
        fetch(childPrepareUrl, {
          method: "POST",
          headers: childHeaders,
          body: JSON.stringify({
            version: childVersions[1],
            identity,
            entry,
            spec: { skinSpec: spec, version: childVersions[1]!.slice(1) },
            ...fields,
          }),
        });
      // A failing entry answers 500 and an entry without a prepare export
      // 501; neither stores anything.
      assert.equal((await childPost({ spec: { mode: "fail" } })).status, 500);
      assert.equal(existsSync(childStore(childVersions[1])), false);
      assert.equal((await childPost({ entry: omit })).status, 501);
      assert.equal(existsSync(childStore(childVersions[1])), false);
      const cold: Response = await childPost({});
      assert.equal(cold.status, 200);
      assert.deepEqual(await cold.json(), {
        identity,
        bytes: expected.byteLength,
        source: "prepared",
      });
      assert.deepEqual(await readFile(childStore(childVersions[1])), expected);
      const repeat: Response = await childPost({});
      assert.deepEqual(await repeat.json(), {
        identity,
        bytes: expected.byteLength,
        source: "hit",
      });
      await rm(childStore(childVersions[1]), { force: true });
      assert.equal((await childPost({})).status, 200);
      assert.deepEqual(await readFile(childStore(childVersions[1])), expected);
      // Corrupt-file recovery: replace: true rebuilds and atomically overwrites
      // a valid-sized damaged archive on disk instead of hitting it.
      await writeFile(
        childStore(childVersions[1]),
        Buffer.alloc(expected.byteLength, 0x55),
      );
      const replaced: Response = await childPost({ replace: true });
      assert.equal(replaced.status, 200);
      assert.deepEqual(await replaced.json(), {
        identity,
        bytes: expected.byteLength,
        source: "prepared",
      });
      assert.deepEqual(await readFile(childStore(childVersions[1])), expected);
      // The browser path serves what the child stored.
      const nodeServed: Response = await fetch(
        `${childBase}/__automovie/human-skin/${childVersions[1]}/${identity.slice(7)}`,
        { headers: childHeaders },
      );
      assert.equal(nodeServed.status, 200);
      assert.deepEqual(
        new Uint8Array(await nodeServed.arrayBuffer()),
        new Uint8Array(expected),
      );
      // Version isolation: under another version the same identity prepares
      // anew rather than hitting the stored archive.
      const isolated: Response = await childPost({
        version: childVersions[0],
        spec: { skinSpec: spec, version: childVersions[0]!.slice(1) },
      });
      assert.deepEqual(
        await readFile(childStore(childVersions[0])),
        createSkinArchiveFixture(identity, 7, childVersions[0]!.slice(1)),
      );
      assert.deepEqual(await readFile(childStore(childVersions[1])), expected);
      assert.deepEqual(await isolated.json(), {
        identity,
        bytes: expected.byteLength,
        source: "prepared",
      });
    } finally {
      try {
        await childPage.close();
      } finally {
        for (const version of childVersions)
          await rm(path.dirname(childStore(version)), {
            recursive: true,
            force: true,
          });
      }
    }
    const script: string = (
      await build({
        entryPoints: [
          path.join(root, "src/internal/test/skin-rig/loadHumanSkinTube.ts"),
        ],
        platform: "browser",
        format: "iife",
        globalName: "Tube",
        bundle: true,
        write: false,
        define: { "process.env.NODE_ENV": '"production"' },
      })
    ).outputFiles[0]!.text;
    const browser: Browser = await chromium.launch();
    const storedFiles: Set<string> = new Set();
    try {
      const tab: Page = await browser.newPage();
      // Give the fixture the host's origin without loading the Inspector UI.
      await tab.route(
        page.url,
        (route: Route): Promise<void> =>
          route.fulfill({ contentType: "text/html", body: "<html></html>" }),
        { times: 1 },
      );
      await tab.goto(page.url);
      await tab.addScriptTag({ content: script });
      const uploads: number[] = [];
      tab.on("request", (request: Request): void => {
        const match: RegExpExecArray | null =
          /^\/__automovie\/human-skin\/(v\d+)\/([0-9a-f]{64})$/u.exec(
            new URL(request.url()).pathname,
          );
        if (match === null) return;
        storedFiles.add(
          path.join(
            root,
            "node_modules",
            ".cache",
            "automovie",
            "human-skin",
            match[1]!,
            match[2]!,
          ),
        );
        if (request.method() === "PUT")
          uploads.push(request.postDataBuffer()?.byteLength ?? 0);
      });
      // First: real Node-side preparation in packages/human via vite's esbuild,
      // followed by a warm hit — neither run prepares inside Chromium.
      const loadHostTube: string = `Tube.loadHumanSkinTube("${key}")`;
      const [hostCoordinates, hostStages]: [number, number] =
        await tab.evaluate<[number, number]>(loadHostTube);
      assert.ok(hostCoordinates > 0);
      assert.equal(hostStages, 0);
      assert.deepEqual(await tab.evaluate<[number, number]>(loadHostTube), [
        hostCoordinates,
        0,
      ]);
      assert.deepEqual(uploads, []);
      // Second: browser fallback upload when the entry lacks the prepare
      // export — one Blob PUT covers both reads without copying bytes into
      // Playwright messages.
      const fallbackKey: string = randomBytes(32).toString("hex");
      const loadFallbackTube: string = `Tube.loadHumanSkinTube("${fallbackKey}", "src/executable/subjects.ts")`;
      const [coordinates, stages]: [number, number] =
        await tab.evaluate<[number, number]>(loadFallbackTube);
      assert.ok(coordinates > 0 && stages > 0);
      assert.deepEqual(await tab.evaluate<[number, number]>(loadFallbackTube), [
        coordinates,
        0,
      ]);
      assert.deepEqual(uploads, [0]);
      assert.equal(storedFiles.size, 2);
      for (const storedFile of storedFiles)
        assert.ok((await readFile(storedFile)).length > 40);
    } finally {
      try {
        await browser.close();
      } finally {
        for (const storedFile of storedFiles)
          await rm(storedFile, { force: true });
      }
    }
  } finally {
    try {
      await page.close();
    } finally {
      await rm(file, { force: true });
    }
  }
}
