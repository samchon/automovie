import type { Browser, Page, Route } from "playwright";

import type { IWarmArchiveWebGL2Report } from "./IWarmArchiveWebGL2Report.ts";

const assert: typeof import("node:assert/strict") = require(
  "node:assert/strict",
);
const fs: typeof import("node:fs") = require("node:fs");
const os: typeof import("node:os") = require("node:os");
const path: typeof import("node:path") = require("node:path");
const { parseArgs }: typeof import("node:util") = require("node:util");
const { build }: typeof import("esbuild") = require("esbuild");
const { chromium }: typeof import("playwright") = require("playwright");

// Measure the live updates of a prepared skin archive in Chromium:
//   node test/src/benchmarks/skin/measure.cts --archive <file> --identity <text>
// It prints the machine, the graphics device and every time and byte count.
// The drawn skin is checked first; the times have no limit, because they
// belong to the machine that printed them.
const PAGE: string = "http://127.0.0.1/skin.html";
const ARCHIVE: string = "http://127.0.0.1/skin.bin";

async function measure(archive: string, identity: string): Promise<void> {
  const script: string = (
    await build({
      entryPoints: [path.join(__dirname, "checkWarmArchiveWebGL2.ts")],
      platform: "browser",
      format: "iife",
      globalName: "WarmArchive",
      bundle: true,
      write: false,
      define: { "process.env.NODE_ENV": '"production"' },
    })
  ).outputFiles[0]!.text;
  const browser: Browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page: Page = await browser.newPage();
    await page.route(PAGE, (route: Route): Promise<void> =>
      route.fulfill({
        contentType: "text/html",
        body: "<!doctype html><title>Skin</title>",
      }),
    );
    await page.route(ARCHIVE, (route: Route): Promise<void> =>
      route.fulfill({
        contentType: "application/octet-stream",
        body: fs.readFileSync(archive),
      }),
    );
    await page.goto(PAGE);
    await page.addScriptTag({ content: script });
    const report: IWarmArchiveWebGL2Report = await page.evaluate<IWarmArchiveWebGL2Report>(
      `WarmArchive.checkWarmArchiveWebGL2(${JSON.stringify(ARCHIVE)}, ${JSON.stringify(identity)})`,
    );
    console.log(
      JSON.stringify(
        { machine: os.cpus()[0]?.model, node: process.version, ...report },
        null,
        2,
      ),
    );
    assert.equal(report.glErrorCount, 0);
    assert.ok(report.litNonEmptyPixels > 0, "The skin draws no lit pixel");
    assert.equal(report.cullingExactFallbacks, 0);
    assert.equal(report.lazyGettersPreserved, true);
    assert.equal(report.preparedMorphBytes, report.inventoryMorphBytes);
    assert.equal(report.groupMorphBytes, report.inventoryMorphBytes);
    assert.ok(
      report.maxInitialGpuError <= 1e-6,
      `The first frame is off by ${report.maxInitialGpuError} m`,
    );
    assert.ok(
      report.maxPostApplyShapeGpuError <= 1e-6,
      `A changed shape is off by ${report.maxPostApplyShapeGpuError} m`,
    );
    assert.equal(report.memoryGeometriesStepLast, report.memoryGeometriesStep0);
    assert.equal(report.memoryTexturesStepLast, report.memoryTexturesStep0);
  } finally {
    await browser.close();
  }
}

const { archive, identity }: { archive?: string; identity?: string } = parseArgs(
  {
    options: { archive: { type: "string" }, identity: { type: "string" } },
  },
).values;
if (archive === undefined || identity === undefined)
  throw new Error("Give --archive <file> and --identity <text>.");
measure(archive, identity).catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
