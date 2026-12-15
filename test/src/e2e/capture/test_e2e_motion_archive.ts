import { AutoMovieHostInspect } from "@automovie/host";
import { build } from "esbuild";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import * as path from "node:path";
import { chromium, type Browser, type Page, type Route } from "playwright";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";

/** Resolve an independent motion module through Vite and read its exact samples twice. */
export async function test_e2e_motion_archive(): Promise<void> {
  const repo: string = repositoryRoot();
  const root: string = path.join(repo, "test");
  const load: NodeJS.Require = createRequire(
    path.join(repo, "packages", "host", "package.json"),
  );
  const vite: { createServer(config: object): Promise<unknown> } = load("vite");
  const module: string = path.join(__dirname, "motion-tracks", "track.ts");
  const script: string = (
    await build({
      entryPoints: [path.join(__dirname, "readMotionArchive.ts")],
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
        vite: {
          createServer: (config: object): Promise<unknown> =>
            vite.createServer({
              ...config,
              optimizeDeps: { noDiscovery: true, include: [] },
            }),
        },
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
        await page.route(
          host.url,
          (route: Route): Promise<void> =>
            route.fulfill({ contentType: "text/html", body: "<html></html>" }),
        );
        await page.goto(host.url);
        await page.addScriptTag({ content: script });
        assert.deepEqual(
          await page.evaluate(
            `Motion.readMotionArchive(${JSON.stringify(url.href)})`,
          ),
          [2, true, true, true, 1, -1, 1],
        );
      } finally {
        await browser.close();
      }
    } finally {
      await host.close();
    }
  }
}
