import { loadFaceFit } from "@automovie/recovery/photo";
import assert from "node:assert/strict";
import type { Locator, Page, Request } from "playwright-core";

import { SITE_BASE } from "../SITE_BASE";
import { checkPhotoEdits } from "./checkPhotoEdits";
import { checkPhotoHair } from "./checkPhotoHair";

/** Submit an unmarked negative control through the exported page and its installed inference runtime. */
export async function checkPhotoRuntime(page: Page, timeout: number): Promise<void> {
  const root: URL = new URL(SITE_BASE + "/models/photo/", page.url());
  await loadFaceFit(root.href);
  const png: string = await page.evaluate((): string => {
    const canvas: HTMLCanvasElement = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    return canvas.toDataURL("image/png").split(",")[1]!;
  });
  const unwanted: string[] = [];
  function inspect(request: Request): void {
    const url: URL = new URL(request.url());
    if (url.protocol === "blob:" || url.protocol === "data:") return;
    if (request.method() !== "GET" || url.origin !== root.origin ||
        url.href.includes("negative-control-") || url.pathname.endsWith(".wasm") || request.postDataBuffer() !== null)
      unwanted.push(request.resourceType());
  }
  async function detect(index: number): Promise<number> {
    const name: string = `negative-control-${index}.png`;
    await page.getByLabel("Front photos").setInputFiles({
      name, mimeType: "image/png", buffer: Buffer.from(png, "base64"),
    });
    // The front-view selector also lists each filename. Wait for the active editor.
    await page.locator(".am-photo-actions strong").filter({ hasText: name }).waitFor({ timeout });
    const find: Locator = page.getByRole("button", { name: "Find guides" });
    const start: number = performance.now();
    await find.click({ timeout });
    await page.getByText("No person found.", { exact: false }).waitFor({ timeout });
    return performance.now() - start;
  }
  const runtime = new URL("PhotoRuntime.js", root).href;
  // The smoke script runs as CommonJS. Keep the native import in the browser.
  const tensors = (): Promise<number> =>
    page.evaluate<number>(`import(${JSON.stringify(runtime)}).then(m => m.default.memory().numTensors)`);
  const unexpected = (): void => { unwanted.push("worker"); };
  page.on("worker", unexpected);
  page.context().on("request", inspect);
  try {
    await page.evaluate(() => {
      performance.clearResourceTimings();
      performance.setResourceTimingBufferSize(1000);
    });
    const firstMs: number = await detect(1);
    const backend: string | null = await page.locator("[data-photo-backend]").getAttribute("data-photo-backend");
    assert.ok(backend === "cpu" || backend === "webgl");
    const graphs = await page.evaluate((prefix) => {
      const resources = performance.getEntriesByType("resource")
        .filter((entry): entry is PerformanceResourceTiming =>
          entry instanceof PerformanceResourceTiming && entry.initiatorType === "fetch" && entry.name.startsWith(prefix));
      return {
        topologies: resources.filter((entry) => entry.name.endsWith("/model.json")).map((entry) => entry.name),
        requests: resources.length,
        decodedBytes: resources.reduce((sum, entry) => sum + entry.decodedBodySize, 0),
        fetchSpanMs: Math.max(...resources.map((entry) => entry.responseEnd)) -
          Math.min(...resources.map((entry) => entry.startTime)),
      };
    }, root.href);
    // A failed WebGL attempt and its CPU retry now share a resource timeline.
    const loads = new Set(graphs.topologies);
    assert.equal(loads.size, 4, "Expected pose and face detection and landmark graphs.");
    const attempts = backend === "cpu" ? 2 : 1;
    for (const graph of loads)
      assert.equal(graphs.topologies.filter((name) => name === graph).length, attempts, graph);
    const retained = await tensors();
    assert.ok(retained > 0, "The page did not retain the detector graphs.");
    const repeatMs: number = await detect(2);
    const requests: number = await page.evaluate((prefix) =>
      performance.getEntriesByType("resource").filter((entry) =>
        entry instanceof PerformanceResourceTiming && entry.initiatorType === "fetch" && entry.name.startsWith(prefix)).length,
    root.href);
    assert.equal(requests, graphs.requests, "A repeated detection fetched model data.");
    assert.equal(await tensors(), retained, "A repeated detection changed the retained tensors.");
    await checkPhotoEdits(page, timeout);
    await checkPhotoHair(page, root, timeout);
    assert.equal(await tensors(), retained, "The segmenter retained tensors after reading.");
    const close: number = performance.now();
    await page.getByRole("button", { name: "Clear photos" }).click();
    await page.getByRole("button", { name: "Find guides" }).waitFor({ state: "detached", timeout });
    assert.equal(await tensors(), 0, "Clearing photos retained detector tensors.");
    console.log("  photo detector", { backend, firstMs, repeatMs, closeMs: performance.now() - close, ...graphs });
    assert.deepEqual(unwanted, [], "A local photo triggered an unexpected network request.");
  } finally {
    page.off("worker", unexpected);
    page.context().off("request", inspect);
  }
}
