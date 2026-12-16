import type { IAutoMovieExportFile } from "@automovie/interface";
import { build } from "esbuild";
import assert from "node:assert/strict";
import { copyFile, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, type Browser, type Page, type Route } from "playwright";

import { createExportCard } from "./createExportCard";
import { damageExportFiles } from "./damageExportFiles";
import { writeExportSubject } from "./writeExportSubject";

interface IExecutable {
  run(argv: readonly string[], root: string, directory: string): Promise<number>;
}

/** Import both relocated file sets in Chromium with the actual Three.js loader. */
export async function test_e2e_export_browser(): Promise<void> {
  const content: string = (await build({
    entryPoints: [path.join(__dirname, "readExportCard.ts")],
    platform: "browser", format: "iife", globalName: "Reader", bundle: true, write: false,
  })).outputFiles[0]!.text;
  const browser: Browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const writer: string = (await build({
      entryPoints: [path.join(__dirname, "writeExportSubject.ts")],
      platform: "browser", format: "iife", globalName: "Writer", bundle: true, write: false,
    })).outputFiles[0]!.text;
    // The detached production has no node_modules. Include its shape capture dependency.
    const expression: Uint8Array = (await build({
      entryPoints: [path.join(__dirname, "exportExpression.ts")],
      platform: "node", format: "esm", bundle: true, write: false,
    })).outputFiles[0]!.contents;
    for (const format of ["glb", "gltf"] as const) {
      let files: readonly IAutoMovieExportFile[] = await createExportCard(format, "Three r187", true);
      const page: Page = await browser.newPage();
      const origin: string = "https://recipient.invalid/";
      await page.route("**/*", async (route: Route): Promise<void> => {
        const url: string = route.request().url();
        if (url === origin)
          return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Import</title>" });
        const file: IAutoMovieExportFile | undefined = files.find((entry: IAutoMovieExportFile): boolean => origin + "moved/" + entry.name === url);
        if (!file) return route.abort();
        return route.fulfill({
          contentType: file.name.endsWith(".png") ? "image/png" : "application/octet-stream",
          body: Buffer.from(file.bytes),
        });
      });
      await page.goto(origin);
      await page.addScriptTag({ content: writer });
      await compareExportHosts(page, format, null);
      await compareExportHosts(page, format, expression);
      await page.addScriptTag({ content });
      const pixels: number[][] = await page.evaluate<number[][]>(`Reader.readExportCard("moved/scene.${format}")`);
      // WebGL reads the bottom row first. The lower-left blue and upper-right
      // green pass the half-alpha threshold. Turning the card swaps left/right.
      const empty: number[] = [0, 0, 0, 0];
      const blue: number[] = [0, 0, 255, 255];
      const green: number[] = [0, 255, 0, 255];
      assert.deepEqual(pixels.slice(0, 2), [
        [...blue, ...empty, ...empty, ...green],
        [...empty, ...blue, ...green, ...empty],
      ]);
      // The chart runs down toward +V. A positive green deflection must
      // reduce the encoded view-space normal's green channel below neutral.
      assert.equal(pixels.length, 4);
      assert.ok(pixels[2]![1]! < 127);
      assert.deepEqual(pixels[2], pixels[3]);
      files = damageExportFiles(files, "tangent");
      await assert.rejects(page.evaluate(`Reader.readExportCard("moved/scene.${format}")`), /lost its signed V axis/u);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

/** Compare a browser SDK, a Node SDK and the production command on one input. */
async function compareExportHosts(page: Page, format: "glb" | "gltf", expression: Uint8Array | null): Promise<void> {
  const subject: "tile" | "expression" = expression ? "expression" : "tile";
  const output: string = await writeExportSubject(format, subject);
  const node: { files: [string, number[]][]; report: unknown } = JSON.parse(output);
  const root: string = await mkdtemp(path.join(tmpdir(), "automovie-parity-"));
  try {
    const entry: string = subject === "tile" ? "exportSubject.ts" : "expression.mjs";
    if (expression) await writeFile(path.join(root, entry), expression, { flag: "wx" });
    else {
      for (const module of ["exportSubject.ts", "exportRequest.ts", "exportSource.ts"])
        await copyFile(path.join(__dirname, module), path.join(root, module));
    }
    const executable: IExecutable = createRequire(__filename)("@automovie/host/executable");
    for (const attempt of [0, 1]) {
      if (attempt) assert.equal(await writeExportSubject(format, subject), output);
      const browser: string = await page.evaluate<string>(`Writer.writeExportSubject("${format}", "${subject}")`);
      assert.equal(browser, output);
      const folder: string = "delivery-" + attempt;
      const argv: string[] = [
        "node", "automovie", "export", "--module", entry, "--format", format,
        "--out", folder, "--report", "audit.json",
      ];
      assert.equal(await executable.run(argv, root, __dirname), 0);
      const destination: string = path.join(root, folder);
      const names: string[] = await readdir(destination);
      assert.equal(names.length, node.files.length + 1);
      assert.deepEqual(new Set(names), new Set([...node.files.map(([name]: [string, number[]]): string => name), "audit.json"]));
      for (const [name, bytes] of node.files)
        assert.deepEqual(await readFile(path.join(destination, name)), Buffer.from(bytes));
      assert.deepEqual(JSON.parse(await readFile(path.join(destination, "audit.json"), "utf8")), node.report);
    }
  } finally {
    await rm(root, { recursive: true });
  }
}
