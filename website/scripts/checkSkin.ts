import { build } from "esbuild";
import path from "node:path";

import { launchBrowser, readBrowserBackend } from "../src/smoke/launchBrowser.ts";

/** Check the built SDK in a blank browser page, without exporting or serving the site. */
async function main(): Promise<void> {
  const bundle = await build({
    entryPoints: ["website/scripts/drawSkin.ts"],
    bundle: true,
    write: false,
    platform: "browser",
    target: "es2022",
    format: "iife",
    globalName: "skin",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [{
      name: "published-sdk",
      setup(builder): void {
        // Workspace manifests point at source until packing. Use the ESM
        // entries built for publication, including transitive SDK imports.
        builder.onResolve({ filter: /^@automovie\/[a-z-]+$/ }, ({ path: name }) => ({
          path: path.resolve("packages", name.slice("@automovie/".length), "lib/index.mjs"),
        }));
      },
    }],
  });
  const backend = readBrowserBackend(process.argv[2]);
  const browser = await launchBrowser(backend);
  try {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => { errors.push(error.stack ?? error.message); });
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.addScriptTag({ content: bundle.outputFiles[0]!.text });
    try {
      await page.evaluate(() => {
        const { skin } = globalThis as unknown as { skin: typeof import("./drawSkin") };
        return skin.check();
      });
    } catch (cause) {
      if (errors.length) throw new AggregateError([cause, ...errors], errors.join("\n"), { cause });
      throw cause;
    }
    if (errors.length) throw new Error(errors.join("\n"));
    console.log("Checked dual quaternion and linear skinning in Chromium using " + backend);
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
