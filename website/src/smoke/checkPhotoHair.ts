import assert from "node:assert/strict";
import type { Page, Worker } from "playwright-core";

/** Exercise the public action with both textured and tied synthetic pixels. */
export async function checkPhotoHair(page: Page, root: URL, timeout: number): Promise<void> {
  await checkMask(page, root, timeout, true);
  await checkMask(page, root, timeout, false);
}

async function checkMask(page: Page, root: URL, timeout: number, texture: boolean): Promise<void> {
  const png: string = await page.evaluate((texture: boolean): string => {
    const canvas: HTMLCanvasElement = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const context = canvas.getContext("2d")!;
    const frame: ImageData = context.createImageData(512, 512);
    for (let i = 0; i < 512 * 512; ++i) {
      const x: number = i % 512 - 256;
      const y: number = Math.floor(i / 512) - 244;
      const face: boolean = (x / 114) ** 2 + (y / 154) ** 2 < 1;
      const fringe: boolean = (x / 142) ** 2 + ((y + 22) / 188) ** 2 < 1 &&
        (y < -84 + 20 * Math.sin(x / 22) || Math.abs(x) > 97);
      const detail: boolean = (Math.abs(x) - 49) ** 2 + (y + 13) ** 2 < 100 ||
        Math.abs(y - 53) < 4 && Math.abs(x) < 38;
      const rgb: number[] = fringe ? [46, 29, 25]
        : face ? detail ? [46, 21, 21] : [230, 174, 153] : [240, 240, 240];
      for (let c = 0; c < 3; ++c)
        frame.data[4 * i + c] = rgb[c]! + (texture ? (i * 419 + c * 167 + i * i) % 17 - 8 : 0);
      frame.data[4 * i + 3] = 255;
    }
    context.putImageData(frame, 0, 0);
    return canvas.toDataURL("image/png").split(",")[1]!;
  }, texture);
  const name: string = texture ? "negative-control-textured.png" : "negative-control-flat.png";
  await page.getByLabel("Front photos").setInputFiles({
    name, mimeType: "image/png", buffer: Buffer.from(png, "base64"),
  });
  if (!texture) {
    // A length without its pixel count invalidates the scale but leaves the mask and color available.
    await page.locator(".am-photo-actions strong").filter({ hasText: name }).waitFor({ timeout });
    await page.getByText("Scale reference", { exact: true }).click({ timeout });
    await page.getByLabel("Length (mm)", { exact: true }).fill("30");
  }
  await page.getByRole("combobox", { name: "Front view", exact: true }).selectOption({ label: name });
  await page.getByRole("checkbox", { name: /Edit hair and include/ }).check();
  const start = performance.now();
  const finished: Promise<void> = page.waitForEvent("worker", {
    predicate: (worker: Worker): boolean => worker.url() === new URL("PhotoSegmentWorker.js", root).href, timeout,
  }).then((worker: Worker) => worker.waitForEvent("close", { timeout })).then(() => undefined);
  await Promise.all([
    finished,
    page.getByRole("button", { name: "Find hair and estimate color" }).click({ timeout }),
  ]);
  const reading = page.getByText("Check the cyan region.", { exact: false });
  await reading.waitFor({ timeout });
  if (!texture) {
    const message = await reading.innerText();
    assert.match(message, /Check the photo scale/);
    assert.doesNotMatch(message, /\d\s*(?:px|mm)\b/);
  }
  const digest: string = await page.locator("img[alt='Front photo for hair sampling'] + canvas")
    .evaluate(async (canvas: HTMLCanvasElement): Promise<string> => {
      const pixels: Uint8ClampedArray = canvas.getContext("2d")!.getImageData(0, 0, 512, 512).data;
      const mask = Uint8Array.from({ length: 512 * 512 }, (_, i) => pixels[4 * i + 3] ? 1 : 0);
      const result = new Uint8Array(await crypto.subtle.digest("SHA-256", mask));
      return Array.from(result, (byte: number): string => byte.toString(16).padStart(2, "0")).join("");
    });
  // Textured matches LiteRT 2.6.0 XNNPACK on the pinned float32 model.
  // Flat locks MediaPipe's row-first argmax (6,899 foreground pixels).
  // Column-first XNNPACK changes three pixels and leaves 6,898 foreground.
  assert.equal(digest, texture
    ? "3d22a582f7d3d9257cb41acda49ed32e26bb29124aa4792292e284ab1d489fa1"
    : "be4f3f8f6dc32c4071a69d3ff09df12421c92606fc2b085ae64b478a782908e7");
  console.log("  photo hair", { texture, elapsedMs: performance.now() - start, digest });
}
