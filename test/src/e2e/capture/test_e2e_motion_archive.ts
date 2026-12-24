import { AutoMovieHostInspect } from "@automovie/host";
import { build } from "esbuild";
import assert from "node:assert/strict";
import * as path from "node:path";
import { chromium, type Browser, type Page, type Route } from "playwright";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";
import { loadPlainVite } from "./loadPlainVite";

/** Resolve each form of a prepared motion module through Vite and read it in a page, twice. */
export async function test_e2e_motion_archive(): Promise<void> {
  for (const { file, reader, expected } of [
    { file: "track.ts", reader: "readMotionArchive", expected: [2, true, true, true, 1, -1, 1] },
    { file: "staging.ts", reader: "readMotionStaging", expected: [0, 2, 3, 3, 3] },
  ])
    await readArchive(file, reader, expected);
}

/** Serve one module two times, and compare what a page reads from it each time. */
async function readArchive(
  file: string,
  reader: string,
  expected: readonly (boolean | number)[],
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
        assert.deepEqual(
          await page.evaluate(
            `Motion.${reader}(${JSON.stringify(url.href)})`,
          ),
          expected,
        );
      } finally {
        await browser.close();
      }
    } finally {
      await host.close();
    }
  }
}
