import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModel, IAutoMoviePerformanceReader } from "@automovie/interface";
import { build } from "esbuild";
import path from "node:path";
import { chromium } from "playwright";
import { REVISION } from "three";

import { checkPropPlayback } from "./checkPropPlayback";
import { prepareExportHandover } from "./prepareExportHandover";
import { readExportProp } from "./readExportProp";

/** Exercise the two prepared transfers in Chromium and reimport each GLB in Node. */
export async function checkPropDeliveries(
  compiler: AutoMovieCompiler,
  carton: IAutoMovieModel,
  transfer: IAutoMoviePerformanceReader,
): Promise<void> {
  const bottle = prepareExportHandover(compiler);
  const script = await build({
    entryPoints: [path.join(__dirname, "readExportProp.ts")],
    platform: "browser",
    format: "iife",
    globalName: "Reader",
    bundle: true,
    write: false,
  });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const origin = "https://recipient.invalid/";
    const files = new Map<string, Uint8Array>();
    await page.route("**/*", async (route) => {
      const url = route.request().url();
      if (url === origin)
        return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Transfers</title>" });
      const bytes = files.get(url);
      if (!bytes) return route.abort();
      return route.fulfill({ contentType: "application/octet-stream", body: Buffer.from(bytes) });
    });
    await page.goto(origin);
    await page.addScriptTag({ content: script.outputFiles[0]!.text });
    for (const { model, film, sites } of [
      {
        model: carton,
        film: transfer,
        sites: [
          { id: "left", part: "left-handle" },
          { id: "right", part: "right-handle" },
        ],
      },
      { ...bottle, sites: [{ id: "body", part: "body" }] },
    ]) {
      for (const format of ["glb", "gltf"] as const) {
        const directory = origin + model.id + "/" + format + "/";
        await checkPropPlayback(model, film, sites, format, `Three r${REVISION}`, async (
          delivery,
          keys,
          probes,
          pointers,
        ) => {
          files.clear();
          for (const file of delivery)
            files.set(directory + file.name, file.bytes);
          const args = JSON.stringify([directory + "scene." + format, keys, probes, pointers]);
          const readers = [await page.evaluate<number[][]>(`Reader.readExportProp(...${args})`)];
          if (format === "glb") {
            const node = await readExportProp(Uint8Array.from(delivery[0]!.bytes).buffer, keys, probes, pointers);
            readers.push(node);
          }
          return readers;
        });
      }
    }
  } finally {
    await browser.close();
  }
}
