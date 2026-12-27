import type { Page } from "playwright-core";

/** Wait for the displayed picture and its drawing buffer to have the same aspect. */
export async function checkStageSize(page: Page, selector: string): Promise<void> {
  await page.waitForFunction((query) => {
    const canvas = document.querySelector<HTMLCanvasElement>(query);
    if (!canvas || !canvas.clientWidth || !canvas.clientHeight) return false;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    return canvas.width === Math.round(canvas.clientWidth * ratio) &&
      canvas.height === Math.round(canvas.clientHeight * ratio) &&
      canvas.getContext("2d")!.getImageData(0, 0, 1, 1).data[3] !== 0;
  }, selector);
}
