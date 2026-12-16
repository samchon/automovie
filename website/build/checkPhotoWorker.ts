import { loadFaceFit } from "@automovie/recovery/photo";
import assert from "node:assert/strict";
import type { Locator, Page, Request, Worker } from "playwright-core";

import { SITE_BASE } from "../src/SITE_BASE";
import { checkPhotoEdits } from "./checkPhotoEdits";
import { checkPhotoHair } from "./checkPhotoHair";

/** Submit an unmarked negative control through the exported page and its actual worker. */
export async function checkPhotoWorker(page: Page, timeout: number): Promise<void> {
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
  page.context().on("request", inspect);
  try {
    const firstMs: number = await detect(1);
    // A failed WebGL session can already have closed before the CPU reply.
    const worker: Worker | undefined = page.workers().find(
      (entry: Worker): boolean => entry.url() === new URL("PhotoWorker.js", root).href,
    );
    assert.ok(worker, "No active detector worker handled the photo.");
    const backend: string | null = await page.locator("[data-photo-backend]").getAttribute("data-photo-backend");
    assert.ok(backend === "cpu" || backend === "webgl");
    const graphs = await worker.evaluate(() => {
      const resources = performance.getEntriesByType("resource")
        .filter((entry): entry is PerformanceResourceTiming =>
          entry instanceof PerformanceResourceTiming && entry.initiatorType === "fetch");
      return {
        topologies: resources.filter((entry) => entry.name.endsWith("/model.json")).length,
        requests: resources.length,
        decodedBytes: resources.reduce((sum, entry) => sum + entry.decodedBodySize, 0),
        fetchSpanMs: Math.max(...resources.map((entry) => entry.responseEnd)) -
          Math.min(...resources.map((entry) => entry.startTime)),
      };
    });
    assert.equal(graphs.topologies, 4, "Expected pose and face detection and landmark graphs.");
    const repeatMs: number = await detect(2);
    assert.ok(page.workers().includes(worker), "A repeated read replaced the detector worker.");
    const requests: number = await worker.evaluate(() =>
      performance.getEntriesByType("resource").filter((entry) =>
        entry instanceof PerformanceResourceTiming && entry.initiatorType === "fetch").length);
    assert.equal(requests, graphs.requests, "A repeated detection fetched model data.");
    await checkPhotoEdits(page, timeout);
    await checkPhotoHair(page, root, timeout);
    const close: number = performance.now();
    await Promise.all([
      worker.waitForEvent("close", { timeout }),
      page.getByRole("button", { name: "Clear photos" }).click(),
    ]);
    console.log("  photo detector", { backend, firstMs, repeatMs, closeMs: performance.now() - close, ...graphs });
    assert.deepEqual(unwanted, [], "A local photo triggered an unexpected network request.");
  } finally {
    page.context().off("request", inspect);
  }
}
