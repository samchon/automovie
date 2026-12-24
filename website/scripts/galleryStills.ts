import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import type { Browser, Locator, Page, Response } from "playwright-core";

import { BakedTake } from "@automovie/gallery";
import type { ITake } from "@automovie/gallery";
import {
  type BrowserBackend,
  launchBrowser,
  readBrowserBackend,
} from "../src/smoke/launchBrowser";

/** Camera labels on the published scene player. */
const VIEWS: readonly string[] = ["Side", "Three-quarter", "Front"];

/** The exported site and the destination for an auditable still set. */
const SITE: string = path.resolve(__dirname, "..");
const OUT: string = path.join(SITE, ".shots", "gallery-stills");

/** One sheet of adjacent frames. Keep the native stills for contact details. */
async function writeSheet(
  page: Page,
  file: string,
  first: number,
  sources: string[],
): Promise<void> {
  const png: string = await page.evaluate(
    async ({ first, sources }): Promise<string> => {
      const columns: number = 4;
      const width: number = 400;
      const images: HTMLImageElement[] = sources.map((source: string) => {
        const image: HTMLImageElement = new Image();
        image.src = source;
        return image;
      });
      await Promise.all(images.map((image) => image.decode()));
      const height: number = Math.round(
        (width * images[0]!.height) / images[0]!.width,
      );
      const canvas: HTMLCanvasElement = document.createElement("canvas");
      canvas.width = columns * width;
      canvas.height = Math.ceil(images.length / columns) * (height + 22);
      const context: CanvasRenderingContext2D = canvas.getContext("2d")!;
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#111";
      context.font = "16px monospace";
      images.forEach((image, index): void => {
        const x: number = (index % columns) * width;
        const y: number = Math.floor(index / columns) * (height + 22);
        context.drawImage(image, x, y, width, height);
        context.fillText(String(first + index), x + 4, y + height + 17);
      });
      return canvas.toDataURL();
    },
    { first, sources },
  );
  fs.writeFileSync(file, Buffer.from(png.slice(png.indexOf(",") + 1), "base64"));
}

/** Seek through the playback control and wait for the shared stage to draw. */
async function seek(page: Page, frame: number): Promise<void> {
  const range: Locator = page.getByRole("slider", { name: "Time" });
  await range.evaluate((element: HTMLInputElement, index: number): void => {
    const value: PropertyDescriptor = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!;
    value.set!.call(element, String(index));
    element.dispatchEvent(new Event("input", { bubbles: true }));
  }, frame);
  await page.waitForFunction(
    (index: number): boolean =>
      document
        .querySelector(".am-transport-scrub")
        ?.getAttribute("aria-valuetext")
        ?.includes(`frame ${index} of `) === true,
    frame,
  );
  await page.evaluate(
    (): Promise<void> =>
      new Promise((resolve: () => void): void => {
        requestAnimationFrame((): void => {
          requestAnimationFrame((): void => resolve());
        });
      }),
  );
}

/** Capture one served scene with its exact take bytes and view controls. */
async function capture(
  page: Page,
  base: URL,
  id: string,
  round: {
    revision: string;
    workingTree: boolean;
    folder: string;
    renderer: string;
  },
): Promise<void> {
  const served: URL = new URL(`scenes/${id}/`, base);
  const url: URL = new URL(`baked/scenes/${id}.take`, base);
  const [response]: [Response, Response | null] = await Promise.all([
    page.waitForResponse(url.href),
    page.goto(served.href, { waitUntil: "load" }),
  ]);
  if (!response.ok())
    throw new Error(`${url.href} returned ${response.status()}`);
  const bytes: Buffer = await response.body();
  const take: ITake = BakedTake.decode(gunzipSync(bytes));
  const folder: string = path.join(round.folder, id);
  fs.mkdirSync(folder, { recursive: true });
  const canvas: Locator = page
    .locator('.am-scene-view:is([data-take="ready"], [data-take="flawed"]) canvas')
    .first();
  await canvas.waitFor({ timeout: 60000 });
  const box: Awaited<ReturnType<Locator["boundingBox"]>> =
    await canvas.boundingBox();
  const instants: number[] = Array.from(
    { length: take.track.frames },
    (_, frame: number): number => frame,
  );
  for (const view of VIEWS) {
    const sources: string[] = [];
    await page
      .getByRole("group", { name: "View" })
      .getByRole("button", { name: view, exact: true })
      .click();
    for (const frame of instants) {
      await seek(page, frame);
      const source: string = await canvas.evaluate(
        (element: HTMLCanvasElement): string => element.toDataURL(),
      );
      const name: string = `${view.toLowerCase()}-${String(frame).padStart(4, "0")}`;
      fs.writeFileSync(
        path.join(folder, `${name}.png`),
        Buffer.from(source.slice(source.indexOf(",") + 1), "base64"),
      );
      sources.push(source);
      if (sources.length === 16 || frame === instants.length - 1) {
        await writeSheet(
          page,
          path.join(folder, `${name}-sheet.png`),
          frame + 1 - sources.length,
          sources,
        );
        sources.length = 0;
      }
    }
  }
  fs.writeFileSync(
    path.join(folder, "record.json"),
    JSON.stringify(
      {
        revision: round.revision,
        workingTree: round.workingTree,
        url: served.href,
        takeSha256: createHash("sha256").update(bytes).digest("hex"),
        scene: id,
        fps: take.track.fps,
        duration: take.duration,
        width: 1440,
        height: 900,
        canvas: box,
        views: VIEWS,
        instants,
        timeline: take.timeline,
        renderer: round.renderer,
      },
      null,
      2,
    ),
  );
  console.log(
    `${id} saved ${instants.length} stills in each of ${VIEWS.length} views`,
  );
}

/** The WebGL renderer the browser draws with, unmasked where it allows. */
async function readRenderer(page: Page): Promise<string> {
  return page.evaluate((): string => {
    const gl: WebGL2RenderingContext | null = document
      .createElement("canvas")
      .getContext("webgl2");
    if (gl === null) return "no WebGL2 context";
    const info: WEBGL_debug_renderer_info | null = gl.getExtension(
      "WEBGL_debug_renderer_info",
    );
    return String(
      gl.getParameter(
        info === null ? gl.RENDERER : info.UNMASKED_RENDERER_WEBGL,
      ),
    );
  });
}

/** Capture from a running production export. */
async function main(): Promise<void> {
  const argv: string[] = process.argv
    .slice(2)
    .filter((arg: string): boolean => arg !== "--");
  const backendAt: number = argv.indexOf("--backend");
  const backend: BrowserBackend = readBrowserBackend(
    backendAt === -1 ? undefined : (argv[backendAt + 1] ?? ""),
  );
  if (backendAt !== -1) argv.splice(backendAt, 2);
  const [address, ...ids]: string[] = argv;
  if (
    address === undefined ||
    ids.length === 0 ||
    ids.some((id: string): boolean => !/^[a-z0-9-]+$/.test(id))
  )
    throw new Error(
      "Name the served site's root URL followed by one or more scene ids",
    );
  const base: URL = new URL(address.endsWith("/") ? address : `${address}/`);
  const revision: string = execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  const workingTree: boolean =
    execFileSync(
      "git",
      ["status", "--porcelain", "--", "website", "gallery", "packages"],
      { encoding: "utf8", cwd: path.join(SITE, "..") },
    ).trim() !== "";
  const started: string = new Date().toISOString().replaceAll(":", "-");
  const folder: string = path.join(OUT, `${revision.slice(0, 8)}-${started}`);
  const browser: Browser = await launchBrowser(backend);
  try {
    const page: Page = await browser.newPage({
      reducedMotion: "reduce",
      viewport: { width: 1440, height: 900 },
    });
    const renderer: string = [
      "website shared stage",
      `Chromium ${browser.version()}`,
      await readRenderer(page),
    ].join(", ");
    for (const id of ids) {
      try {
        await capture(page, base, id, {
          revision,
          workingTree,
          folder,
          renderer,
        });
      } catch (error: unknown) {
        process.exitCode = 1;
        console.error(id, error);
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
