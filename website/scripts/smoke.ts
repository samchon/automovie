// Open the built site in a headless browser and check that its pages run.
//
//   pnpm run smoke [--shots] [--only <case pattern>] [--backend gpu|software]
//
// The type check cannot see what only the browser bundle
// does, such as a package source the bundler compiled wrongly. This serves
// `out/`, opens each page below, waits for what it must show, and fails on a
// missing element, a page error, a console error, a failed request, a page
// that creates more WebGL contexts than it may, an address that does not
// arrive where it should, or a text, an edge or a focus ring too pale for the
// ground it is shown on in either theme. Each page's time to show what it
// must is logged, and with `--shots` each page is saved once checked as
// `.shots/smoke-<n>.png`, which git ignores. The browser draws on the GPU
// unless `--backend software` asks for SwiftShader, as CI does on its GPU-less
// runner.
import type { IAutoMoviePlayback } from "@automovie/interface";
import fs from "node:fs";
import type http from "node:http";
import path from "node:path";
import {
  type Browser,
  type BrowserContext,
  type ConsoleMessage,
  type Locator,
  type Page,
  type Request,
} from "playwright-core";

import { manifest } from "../src/showcase/catalog/manifest";
import { archetypeSmokeCases } from "../src/smoke/catalogue/archetypeSmokeCases";
import { checkPhotoWorker } from "../src/smoke/checkPhotoWorker";
import { type IContrastFinding, type IContrastReport, measureContrast } from "../src/smoke/measureContrast";
import {
  type BrowserBackend,
  launchBrowser,
  readBrowserBackend,
} from "../src/smoke/launchBrowser";
import { serveExport } from "../src/smoke/serveExport";

/** One page to open and what it must show. */
interface ICase {
  /** What the case is, for the log. */
  name: string;

  /** The path under the site's root, with its query and fragment. */
  path: string;

  /** Selectors that must each match within the time limit. */
  shows: string[];

  /** Selectors that must match nothing once the others do. */
  lacks: string[];

  /** The most WebGL contexts the page may create; unchecked when absent. */
  contexts?: number;

  /** The path, under the site's root, the page must end on. */
  arrives?: string;

  /** Whether the browser asks for reduced motion. */
  reduced?: boolean;

  /** A further check once the selectors match, adding what it finds to problems. */
  check?: (page: Page, problems: string[]) => Promise<void>;
}

/** Whether each page is saved as a screenshot once checked. */
const SHOTS: boolean = process.argv.includes("--shots");

/** Restrict a local smoke run to a case name or path. */
const ONLY_AT: number = process.argv.indexOf("--only");
if (ONLY_AT !== -1 && process.argv[ONLY_AT + 1] === undefined)
  throw new Error("--only requires a case pattern");
const ONLY: RegExp | null =
  ONLY_AT === -1 ? null : new RegExp(process.argv[ONLY_AT + 1]!);

/** How the browser draws WebGL: `--backend`, the GPU by default. */
const BACKEND_AT: number = process.argv.indexOf("--backend");
const BACKEND: BrowserBackend = readBrowserBackend(
  BACKEND_AT === -1 ? undefined : (process.argv[BACKEND_AT + 1] ?? ""),
);

/** The longest a page may take to compute and draw in the headless browser before its case fails. */
const COMPUTE_LIMIT: number = 180000;

const CASES: readonly ICase[] = [
  {
    name: "photo recovery runs locally with the installed detector and face coefficients",
    path: "human/photo/",
    shows: [".am-photo input[type=file]"],
    lacks: [],
    check: (page: Page): Promise<void> => checkPhotoWorker(page, COMPUTE_LIMIT),
  },
  {
    name: "landing shows its screenplay and its scene graph",
    path: "",
    shows: [
      ".am-hero h1",
      ".am-script-beats li",
      ".am-graph svg",
      ".am-chain-step[data-reveal]",
      'a[href="/archetypes/"]',
      '.am-library-head a[href="/motions/"]',
      'nav[aria-label="Tools"] a[href="/motions/"]',
      '.am-hero a[href="/docs/sdk/"]',
    ],
    lacks: ["canvas"],
    contexts: 0,
    check: checkLanding,
  },
  {
    name: "archetypes draw their cards",
    path: "archetypes/",
    shows: [".am-object-card .am-object-view canvas", ".am-index-nav"],
    lacks: [".am-alert"],
    contexts: 1,
    check: checkFamilies,
  },
  {
    name: "archetypes under reduced motion render as the server did",
    path: "archetypes/",
    shows: [".am-object-card .am-object-view canvas"],
    lacks: [".am-alert"],
    reduced: true,
  },
  {
    name: "archetypes draw only families with matching results in the index",
    path: "archetypes/?q=table",
    shows: [".am-index-category", ".am-index-shown:not(:empty)"],
    lacks: [".am-alert", ".am-status"],
    check: checkFamilies,
  },
  {
    name: "archetypes draw an empty index when nothing matches",
    path: "archetypes/?q=zzzxxyy",
    shows: [".am-status"],
    lacks: [".am-alert", ".am-index-category"],
    check: checkFamilies,
  },
  ...archetypeSmokeCases(),
  {
    name: "motion studies list every scene without a drawing context",
    path: "motions/",
    shows: [
      'main [aria-label="Motion catalogue"]',
      '[data-scene-id="idle-quiet-stand"]',
    ],
    lacks: ["canvas", '[data-scene-status="error"]'],
    contexts: 0,
    check: checkStudies,
  },
  {
    name: "motion studies open a shared scene and seek in both directions",
    path: "motions/?scene=idle-quiet-stand",
    shows: [
      '[data-showcase][data-active-scene="idle-quiet-stand"][data-scene-status="ready"] canvas',
      '[role="group"][aria-label="Playback"] [aria-label="Second"]',
    ],
    lacks: ['[data-scene-status="error"]'],
    check: checkPlayback,
  },
  {
    name: "the former Human address arrives at the landing page",
    path: "human/",
    arrives: "",
    shows: [".am-hero h1"],
    lacks: [],
  },
  {
    name: "the docs open",
    path: "docs/screenplay/review/",
    shows: ["article h1", "nav"],
    lacks: [],
  },
  {
    name: "the SDK guide links to compiler sessions and the generated API",
    path: "docs/sdk/",
    shows: [
      'article a[href="/docs/sdk/compiler/"]',
      'article a[href$="/api/modules/_automovie_compiler.html"]',
    ],
    lacks: ["canvas"],
    contexts: 0,
  },
  {
    name: "the evidence guide shows the screenplay and source citations",
    path: "docs/sdk/authoring/",
    shows: [
      'article pre:has-text("@evidence docs/body/brief/")',
      'article pre:has-text("@evidence docs/body/screenplay/")',
    ],
    lacks: ["canvas"],
    contexts: 0,
  },
  {
    name: "the API reference opens a function's entry",
    path: "api/functions/_automovie_archetypes.AutoMovieArchetypeTable.create.html",
    shows: ['h1:has-text("create")'],
    lacks: [],
  },
];
/**
 * Counts the WebGL contexts a page creates, installed before any of its scripts
 * run.
 */
const COUNTERS: string = `
  window.__amContexts = 0;
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    const made = getContext.call(this, kind, ...rest);
    if (made !== null && String(kind).startsWith("webgl") && !this.__amCounted) {
      this.__amCounted = true;
      window.__amContexts++;
    }
    return made;
  };
`;

/** Measure what the open page shows and add what is too pale to its problems. */
async function checkContrast(page: Page, problems: string[]): Promise<void> {
  const report: IContrastReport = await page.evaluate(measureContrast);
  if (report.measured === 0) problems.push("contrast: nothing was measured");
  for (const { element, part, state, front, back, ratio, least } of report.findings)
    problems.push(
      `contrast: the ${part} of ${element} (${state}) is rgb(${front.join(", ")}) on rgb(${back.join(", ")}), ${ratio.toFixed(2)}:1 below ${least}:1`,
    );
  console.log(
    `  measured the contrast of ${report.measured} texts, edges and rings; ${report.overPicture} texts stand on a picture and were not measured`,
  );
}

/** Plant a pale text and require that the measure finds it, so a broken measure cannot pass. */
async function checkContrastMeasure(page: Page): Promise<void> {
  const planted: string = "am-smoke-pale";
  await page.evaluate((name: string): void => {
    const text: HTMLParagraphElement = document.createElement("p");
    text.className = name;
    text.textContent = "Pale";
    text.style.cssText = "color: #aaaaaa; background: #ffffff";
    document.body.append(text);
  }, planted);
  const { findings }: IContrastReport = await page.evaluate(measureContrast);
  await page.evaluate(
    (name: string): void => document.querySelector(`.${name}`)?.remove(),
    planted,
  );
  if (
    !findings.some(
      ({ element, part }: IContrastFinding): boolean =>
        element === `p.${planted}` && part === "text",
    )
  )
    throw new Error("The contrast measure missed a planted pale text");
}

/** A title on the second line must still fit inside its button. */
async function checkStudies(page: Page, problems: string[]): Promise<void> {
  const original = page.viewportSize()!;
  for (const width of [390, original.width]) {
    await page.setViewportSize({ width, height: original.height });
    const buttons = await page.evaluate(async () => {
      await document.fonts.ready;
      return Array.from(document.querySelectorAll("[data-scene-id]"), (button) => {
        const title: Element | null = button.querySelector("[data-scene-title]");
        const text: DOMRect | undefined = title?.getBoundingClientRect();
        const box: DOMRect = button.getBoundingClientRect();
        return {
          id: button.getAttribute("data-scene-id"),
          title: title?.textContent,
          fits: text !== undefined && text.width > 0 && text.height > 0 &&
            text.left >= box.left && text.right <= box.right &&
            text.top >= box.top && text.bottom <= box.bottom,
        };
      });
    });
    if (buttons.length !== manifest.length)
      problems.push(`${width}px: expected ${manifest.length} scenes, found ${buttons.length}`);
    const missing: string[] = manifest.flatMap(({ id, title }, index) => {
      const button = buttons[index];
      return button?.id === id && button.title === title && button.fits ? [] : [id];
    });
    if (missing.length)
      problems.push(`${width}px: missing or clipped scene titles: ${missing.join(", ")}`);
  }
}

/** A shared scene must play, seek and accept history without reopening its worker. */
async function checkPlayback(page: Page, problems: string[]): Promise<void> {
  await page.evaluate(async (): Promise<void> => {
    const playback: IAutoMoviePlayback | undefined =
      (window as IAutoMoviePlayback.IHost).__automoviePlayback;
    if (playback === undefined) throw new Error("The inspector has no playback.");
    await playback.ready;
    if (playback.duration <= 0) throw new Error("The scene has no duration.");
    playback.pause();
    for (const second of [playback.duration, 0]) {
      await new Promise<void>((resolve, reject) => {
        const stop = playback.presented(({ mediaTime }) => {
          if (mediaTime !== second) return;
          stop();
          clearTimeout(timer);
          resolve();
        });
        const timer = setTimeout(() => {
          stop();
          reject(new Error(`The inspector did not show second ${second}.`));
        }, 30000);
        playback.currentTime = second;
      });
      if (playback.currentTime !== second)
        throw new Error(`The playhead disagrees with the frame at ${second}.`);
    }
  });
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.waitForFunction((): boolean =>
    (window as IAutoMoviePlayback.IHost).__automoviePlayback!.currentTime > 0,
  );
  await page.evaluate((): void =>
    (window as IAutoMoviePlayback.IHost).__automoviePlayback!.pause(),
  );
  await checkContrast(page, problems);
  const original = page.viewportSize()!;
  await page.setViewportSize({ width: 390, height: original.height });
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
    problems.push("The open inspector is wider than the phone.");
  const search = page.getByRole("searchbox", { name: "Search scenes" });
  const selected = page.locator('[data-scene-id="idle-quiet-stand"]');
  await search.fill("pour");
  await selected.waitFor({ state: "detached" });
  const stage = await page.getByRole("region", { name: "Selected scene" }).boundingBox();
  const catalogue = await page.getByRole("complementary", { name: "Motion catalogue" }).boundingBox();
  if (!stage || !catalogue || stage.y + stage.height > catalogue.y)
    problems.push("Filtering the catalogue moved the open scene below it on the phone.");
  await search.clear();
  await selected.waitFor();
  await page.setViewportSize(original);

  const workers = page.workers();
  await page.evaluate((): void => {
    const address: URL = new URL(location.href);
    address.searchParams.set("views", "front@ortho");
    address.searchParams.set("shade", "clay");
    history.pushState(history.state, "", address);
  });
  await page.goBack();
  await page.goForward();
  await page.waitForFunction((): boolean => {
    const link = document.querySelector<HTMLAnchorElement>("a[data-scene-link]");
    if (!link) return false;
    const params: URLSearchParams = new URL(link.href).searchParams;
    const view = document.querySelector<HTMLSelectElement>('select[aria-label="View"]');
    const shade = document.querySelector<HTMLSelectElement>('select[aria-label="Shade"]');
    return params.get("scene") === "idle-quiet-stand" &&
      params.get("views") === "front@ortho" && params.get("shade") === "clay" &&
      view?.selectedOptions[0]?.textContent === "front" && shade?.value === "clay";
  });
  await page.goBack();
  await page.waitForFunction((): boolean =>
    document.querySelector<HTMLSelectElement>('select[aria-label="View"]')
      ?.selectedOptions[0]?.textContent === "film" &&
    document.querySelector<HTMLSelectElement>('select[aria-label="Shade"]')?.value === "beauty",
  );
  if (workers.length !== 1 || page.workers().length !== 1 || page.workers()[0] !== workers[0])
    problems.push("A change of view must keep the scene's single worker.");
}

/** Follow the graph by keyboard, then check the missing beat and its repair. */
async function checkLanding(page: Page, problems: string[]): Promise<void> {
  if ((await page.title()) !== "Stage a screenplay in 3D | AutoMovie")
    problems.push(`Unexpected landing title: ${await page.title()}`);
  if ((await page.locator("main").count()) !== 1)
    problems.push("The landing page needs a single main landmark.");
  if ((await page.locator(".am-script-page h2").count()) !== 1)
    problems.push("The screenplay heading must follow the page heading.");

  const nodes: Locator = page.locator(".am-graph-node");
  if ((await nodes.count()) === 0)
    problems.push("The scene graph has no nodes.");
  const passage: Locator = page.locator(".am-graph-passage");
  const hint: string = await passage.innerText();
  for (const node of await nodes.all()) {
    await node.focus();
    if (
      (await node.getAttribute("tabindex")) !== "0" ||
      (await node.getAttribute("data-on")) !== "true" ||
      (await passage.innerText()) === hint
    )
      problems.push(`No keyboard trace for ${await node.textContent()}`);
  }
  const toggle: Locator = page.locator(".am-graph-switch");
  await toggle.press("Enter");
  await page.locator('.am-terminal[data-failed="true"]').waitFor();
  await checkContrast(page, problems);
  await toggle.press("Space");
  await page.locator('.am-terminal[data-failed="false"]').waitFor();
  await page.evaluate((): void => window.scrollTo(0, 0));
}

/** Every family in the index must have a matching section in the same order. */
async function checkFamilies(page: Page, problems: string[]): Promise<void> {
  const links: string[] = await page.locator(".am-index-nav a").evaluateAll(
    (items: Element[]): string[] =>
      items.map((a: Element): string => a.getAttribute("href")!),
  );
  const sections: string[] = await page.locator(".am-index-category").evaluateAll(
    (items: Element[]): string[] =>
      items.map((section: Element): string => `#${section.id}`),
  );
  if (
    links.length !== sections.length ||
    links.some((href: string, i: number): boolean => href !== sections[i])
  )
    problems.push(
      `The index links to ${links.join(", ")} for sections ${sections.join(", ")}.`,
    );
}

async function main(): Promise<void> {
  if (ONLY === null) await import("../src/smoke/catalogue/check");
  const selected: readonly ICase[] =
    ONLY === null
      ? CASES
      : CASES.filter((each: ICase): boolean =>
          ONLY.test(`${each.name} ${each.path}`),
        );
  if (selected.length === 0) throw new Error("No smoke case matches --only");
  const served: { server: http.Server; address: string } = await serveExport(0);
  const browser: Browser = await launchBrowser(BACKEND);
  const failures: string[] = [];
  const measured: Set<string> = new Set();
  try {
    for (const each of selected) {
      const context: BrowserContext = await browser.newContext({
        reducedMotion: each.reduced === true ? "reduce" : "no-preference",
        viewport: { width: 1440, height: 900 },
      });
      await context.addInitScript(COUNTERS);
      const page: Page = await context.newPage();
      const problems: string[] = [];
      page.on("console", (message: ConsoleMessage): void => {
        if (message.type() === "error")
          problems.push(`console: ${message.text()}`);
      });
      page.on("pageerror", (error: Error): void => {
        problems.push(`error: ${error.message}`);
      });
      page.on("requestfailed", (request: Request): void => {
        problems.push(`failed request: ${request.url()}`);
      });
      const opened: number = Date.now();
      await page.goto(`${served.address}${each.path}`, { waitUntil: "load" });
      if (each.arrives !== undefined)
        try {
          await page.waitForURL(`${served.address}${each.arrives}`, {
            timeout: 30000,
          });
        } catch {
          problems.push(`arrived at ${page.url()}, not ${each.arrives}`);
        }
      for (const selector of each.shows)
        try {
          await page.waitForSelector(selector, {
            state: "attached",
            timeout: COMPUTE_LIMIT,
          });
        } catch {
          problems.push(`missing: ${selector}`);
        }
      console.log(
        `  shown in ${((Date.now() - opened) / 1000).toFixed(1)} s after it was opened`,
      );
      if (each.check !== undefined)
        try {
          await each.check(page, problems);
        } catch (error: unknown) {
          problems.push(error instanceof Error ? error.message : String(error));
        }
      for (const selector of each.lacks)
        if ((await page.locator(selector).count()) !== 0)
          problems.push(
            `unexpected: ${selector}: ${((await page.locator(selector).first().textContent()) ?? "").slice(0, 300)}`,
          );
      // Each page is measured once. TypeDoc styles the pages of the API.
      const at: string = new URL(page.url()).pathname;
      if (!measured.has(at) && !each.path.startsWith("api/"))
        try {
          if (measured.size === 0) await checkContrastMeasure(page);
          if (
            (await page.locator('a[href="#nextra-skip-nav"]').count()) > 0 &&
            (await page.locator("#nextra-skip-nav").count()) !== 1
          )
            problems.push("The skip link needs one destination.");
          measured.add(at);
          await checkContrast(page, problems);
        } catch (error: unknown) {
          problems.push(error instanceof Error ? error.message : String(error));
        }
      if (each.contexts !== undefined) {
        const made: number = await page.evaluate(
          (): number =>
            (window as unknown as { __amContexts: number }).__amContexts,
        );
        if (made > each.contexts)
          problems.push(
            `created ${made} WebGL contexts, more than ${each.contexts}`,
          );
      }

      if (SHOTS) {
        const out: string = path.resolve(__dirname, "..", ".shots");
        fs.mkdirSync(out, { recursive: true });
        await page.screenshot({
          path: path.join(out, `smoke-${CASES.indexOf(each)}.png`),
        });
      }
      console.log(`${problems.length === 0 ? "pass" : "FAIL"} ${each.name}`);
      for (const problem of problems) {
        console.log(`  ${problem}`);
        failures.push(`${each.name}: ${problem}`);
      }
      await context.close();
    }
  } finally {
    await browser.close();
    served.server.close();
  }
  if (failures.length !== 0) process.exit(1);
}
main().catch((error: unknown): void => {
  console.error(error);
  process.exit(1);
});
