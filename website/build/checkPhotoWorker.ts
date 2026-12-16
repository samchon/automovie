import { loadFaceFit } from "@automovie/recovery/photo";
import assert from "node:assert/strict";
import type { Locator, Page, Request, Worker } from "playwright-core";

import { SITE_BASE } from "../src/SITE_BASE";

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
        url.href.includes("negative-control.png") || request.postDataBuffer() !== null)
      unwanted.push(request.resourceType());
  }
  page.context().on("request", inspect);
  try {
    await page.getByLabel("Front photos").setInputFiles({
      name: "negative-control.png", mimeType: "image/png", buffer: Buffer.from(png, "base64"),
    });
    const find: Locator = page.getByRole("button", { name: "Find guides" });
    await find.click({ timeout });
    await page.getByText("No person found.", { exact: false }).waitFor({ timeout });
    // A failed WebGL session can already have closed before the CPU reply.
    const worker: Worker | undefined = page.workers().find(
      (entry: Worker): boolean => entry.url() === new URL("PhotoWorker.js", root).href,
    );
    assert.ok(worker, "No active detector worker handled the photo.");
    await Promise.all([
      worker.waitForEvent("close", { timeout }),
      page.getByRole("button", { name: "Clear photos" }).click(),
    ]);
    assert.deepEqual(unwanted, [], "A local photo triggered an unexpected network request.");
  } finally {
    page.context().off("request", inspect);
  }
}
