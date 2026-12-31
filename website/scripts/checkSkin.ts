import { publishedBrowserModules } from "@automovie/config/published-browser-modules";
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
        const resolve = publishedBrowserModules(path.resolve("website"));
        builder.onResolve({ filter: /^@automovie\// }, ({ path: name, kind }) => ({
          path: resolve(name, kind === "require-call" || kind === "require-resolve" ? "require" : "import"),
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
      const measured = await page.evaluate(() => {
        const { skin } = globalThis as unknown as { skin: typeof import("./drawSkin") };
        return skin.check();
      });
      console.log(measured.join("\n"));
    } catch (cause) {
      if (errors.length) throw new AggregateError([cause, ...errors], errors.join("\n"), { cause });
      throw cause;
    }
    if (errors.length) throw new Error(errors.join("\n"));
    console.log("Checked dual quaternion and linear skinning, its precision up to 1000 m and moving cutouts in Chromium using " + backend);
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
