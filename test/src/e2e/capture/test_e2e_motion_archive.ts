import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieHostInspect } from "@automovie/host";
import { build } from "esbuild";
import assert from "node:assert/strict";
import * as path from "node:path";
import { chromium, type Browser, type Page, type Route } from "playwright";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";
import { listDifferences } from "./listDifferences";
import { loadPlainVite } from "./loadPlainVite";
import moving from "./motion-tracks/moving";
import { recordMotion } from "./recordMotion";

/**
 * Resolve a staged motion module through Vite and read it in a page, twice.
 *
 * A ball, a walking person and the wheels of a car have the same state to the last bit in
 * Chromium and in Node.
 */
export async function test_e2e_motion_archive(): Promise<void> {
  await readArchive("staging.ts", "readMotionStaging", (read) => assert.deepEqual(read, [0, 2, 3, 3, 3]));

  const here: readonly unknown[] = recordHere();
  await readArchive("moving.ts", "readMotionRecord", (read) => {
    const differences: readonly string[] = listDifferences(here, read);
    assert.equal(differences.length, 0, `Node and Chromium differ in ${differences.length} values: ${differences.slice(0, 20).join("; ")}`);
  });
}

/** Record in this process the motion that the module declares. */
function recordHere(): readonly unknown[] {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const declared = compiler.replace(moving.declarations);
    if (!declared.success) assert.fail(JSON.stringify(declared.errors));
    const compiled = compiler.staging.compile({ staging: moving.staging });
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    return recordMotion(compiled.value.motion);
  } finally {
    compiler.close();
  }
}

/** Serve one module two times, and check what a page reads from it each time. */
async function readArchive(
  file: string,
  reader: string,
  check: (read: unknown) => void,
): Promise<void> {
  const repo: string = repositoryRoot();
  const root: string = path.join(repo, "test");
  const vite: loadPlainVite.IVite = loadPlainVite("host");
  const module: string = path.join(__dirname, "motion-tracks", file);
  const script: string = (
    await build({
      entryPoints: [path.join(__dirname, `${reader}.ts`)],
      bundle: true,
      platform: "browser",
      format: "iife",
      globalName: "Motion",
      write: false,
    })
  ).outputFiles[0]!.text;
  let address: string | undefined;
  for (let i: number = 0; i < 2; i++) {
    const host: AutoMovieHostInspect.IServedPage =
      await AutoMovieHostInspect.servePage({
        root,
        module,
        port: null,
        props: null,
        vite,
      });
    try {
      const url: URL = new URL(
        `/@fs/${module.split(path.sep).join("/")}`,
        host.url,
      );
      const response: Response = await fetch(url);
      const code: string = await response.text();
      assert.equal(response.status, 200, code.slice(0, 500));
      const endpoint: string | undefined = code.match(
        /\/__automovie\/motion\/[a-f0-9]{64}/u,
      )?.[0];
      assert.ok(endpoint, code.slice(0, 500));
      if (address !== undefined) assert.equal(endpoint, address);
      address = endpoint;
      const target: URL = new URL(endpoint, host.url);
      assert.equal((await fetch(target)).status, 403);
      const result: Response = await fetch(target, {
        headers: { "Sec-Fetch-Site": "same-origin" },
      });
      assert.equal(result.status, 200);
      if (i === 1) assert.equal(result.headers.get("X-AutoMovie-Cache"), "hit");
      await result.body?.cancel();
      const browser: Browser = await chromium.launch();
      try {
        const page: Page = await browser.newPage();
        await page.route(host.url, (route: Route): Promise<void> =>
          route.fulfill({ contentType: "text/html", body: "<html></html>" }),
        );
        await page.goto(host.url);
        await page.addScriptTag({ content: script });
        check(await page.evaluate(`Motion.${reader}(${JSON.stringify(url.href)})`));
      } finally {
        await browser.close();
      }
    } finally {
      await host.close();
    }
  }
}
