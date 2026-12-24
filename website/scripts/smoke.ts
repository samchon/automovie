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
// ground it is shown on in either theme. The cases check that the cards show the baked
// stills, that a card pointed at plays its take, and that a scene's and a
// motion's page play their baked takes. Each page's time to show what it
// must is logged, and with `--shots` each page is saved once checked as
// `.shots/smoke-<n>.png`, which git ignores. `pnpm run bake` must have run
// before the build. The browser draws on the GPU unless `--backend software`
// asks for SwiftShader, as CI does on its GPU-less runner.
import { compressToEncodedURIComponent } from "lz-string";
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

import { GALLERY_MOTION_EXAMPLES, SCENES } from "@automovie/gallery";
import type { IScene } from "@automovie/gallery";
import { MotionInventory } from "@automovie/gallery/compute";
import { BakedClient } from "../src/baked/BakedClient";
import { BakedManifest } from "../src/baked/BakedManifest";
import type { IBakedManifest } from "../src/baked/IBakedManifest";
import { MotionIndex } from "../src/motions/package/MotionIndex";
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

  /** The baked take this page must read successfully from the static export. */
  baked?: string;

  /** A further check once the selectors match, adding what it finds to problems. */
  check?: (page: Page, problems: string[]) => Promise<void>;
}

/** The action the refused composition names, which the vocabulary lacks. */
const UNKNOWN: string = "levitate";

/** A composition whose second action the vocabulary lacks; the first one plays. */
const REFUSED: string = compressToEncodedURIComponent(
  JSON.stringify({
    version: 3,
    seed: "smoke",
    performers: [
      {
        subject: "a",
        body: "m1",
        x: 0,
        z: 0,
        yaw: 0,
        proficiency: "trained",
        actions: [
          { name: "stand", params: { hold: 1 } },
          { name: UNKNOWN, params: {} },
        ],
      },
    ],
    mutuals: [],
  }),
);

/** A saved half-second standing take. */
const SAVED: string = compressToEncodedURIComponent(
  JSON.stringify({
    version: 3,
    seed: "saved",
    performers: [
      {
        subject: "a",
        body: "m1",
        x: 0,
        z: 0,
        yaw: 0,
        proficiency: "trained",
        actions: [{ name: "stand", params: { hold: 0.5 } }],
      },
    ],
    mutuals: [],
  }),
);

/** What the build baked, which the pages below play. */
const MANIFEST: IBakedManifest = BakedManifest.read();

/**
 * The scene the scene page cases open: the first one whose first take the
 * build baked and that has a second take to compute on request.
 */
const PLAYED: IScene = required(
  "The build baked no scene with a second take",
  SCENES.find(
    ({ id, takes }: IScene): boolean =>
      MANIFEST.scenes[id] !== undefined && takes.length > 1,
  ),
);

/**
 * The motion the motion cases open: the first one the build baked alone and
 * whose page links its template's own API entry.
 */
const MOTION: MotionIndex.IDetail = required(
  "The build baked no motion alone",
  MotionIndex.names()
    .map(MotionIndex.detail)
    .find(
      ({ play, namespace }: MotionIndex.IDetail): boolean =>
        play?.baked === "motion" && namespace !== null,
    ),
);

/** The first family whose former page forwards to the catalogue. */
const FAMILY: string = required(
  "No family of motions has a former page",
  MotionIndex.families()[0],
);

/** The first scene the packages cannot compose yet; undefined when none waits. */
const WAITING: IScene | undefined = SCENES.find(
  ({ composition, hidden }: IScene): boolean =>
    composition === null && hidden !== true,
);

/** Take a subject the build must have, or say what it lacks. */
function required<Value>(lack: string, value: Value | undefined): Value {
  if (value === undefined) throw new Error(lack);
  return value;
}

/** A drawn scene view: a canvas inside a view that finished loading. */
const DRAWN: string = '.am-scene-view[aria-busy="false"] canvas';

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

/**
 * The longest a take may take to compute and draw in the headless browser,
 * which poses on the CPU alone, before the case fails.
 */
const COMPUTE_LIMIT: number = 180000;

/** The first baked example, which both scene galleries list. */
const HOVER_SCENE: string = required(
  "The build baked no motion example",
  GALLERY_MOTION_EXAMPLES.find(
    ({ id }: IScene): boolean => MANIFEST.scenes[id] !== undefined,
  ),
).id;

const ENTITY_SCENES: readonly IScene[] = SCENES.filter(
  (scene: IScene): boolean => scene.composition?.entityMotion !== undefined,
);
if (ENTITY_SCENES.length === 0)
  throw new Error("The site lists no stock entity study");

/** A baked still on a card. */
function STILL(kind: "scenes" | "motions"): string {
  return `img[src*="/baked/${kind}/"]`;
}

/**
 * Pointing at an example's card plays its baked take in place of its still;
 * the time from pointing to drawing is logged.
 */
async function hoverCard(page: Page, problems: string[]): Promise<void> {
  const card: Locator = page
    .locator(`.am-scene-card:has(img[src$="/baked/scenes/${HOVER_SCENE}.svg"])`);
  const started: number = Date.now();
  await card.hover();
  try {
    await card
      .locator(DRAWN)
      .waitFor({ state: "attached", timeout: COMPUTE_LIMIT });
    console.log(
      `  ${HOVER_SCENE} drew its take ${((Date.now() - started) / 1000).toFixed(1)} s after it was pointed at`,
    );
  } catch {
    problems.push(`${HOVER_SCENE} did not play its take when pointed at`);
  }
}

/** What a view shows only of a take that failed or does not play as declared. */
const FLAWED: string[] = [
  ".am-scene-view-note.am-danger-text",
  ".am-scene-findings",
];

const CASES: readonly ICase[] = [
  {
    name: "photo recovery runs locally with the installed detector and face coefficients",
    path: "human/photo/",
    shows: [".am-photo input[type=file]"],
    lacks: [],
    check: (page: Page): Promise<void> => checkPhotoWorker(page, COMPUTE_LIMIT),
  },
  {
    name: "landing plays its screenplay beside its take",
    path: "",
    shows: [
      ".am-hero h1",
      '.am-script-stage .am-figure-canvas[data-state="playing"] canvas',
      '.am-script-beats li[data-active="true"]',
      ".am-graph svg",
      'a[href="/scenes/"]',
      ".am-motion-code .am-line-mark",
    ],
    lacks: [".am-scene-view"],
    contexts: 0,
  },
  {
    name: "landing under reduced motion holds its figures",
    path: "",
    shows: ['.am-script-stage .am-figure-canvas[data-state="paused"] canvas'],
    lacks: ['.am-figure-canvas[data-state="playing"]'],
    reduced: true,
  },
  {
    name: "scenes gallery shows baked stills and plays a card pointed at",
    path: "scenes/",
    shows: [`.am-scene-card ${STILL("scenes")}`, ".am-chips"],
    lacks: FLAWED,
    contexts: 1,
    check: hoverCard,
    baked: BakedClient.address("scene", HOVER_SCENE, "take"),
  },
  {
    name: "a scene page plays its baked take, its code and its takes",
    path: `scenes/${PLAYED.id}/`,
    shows: [`.am-scene-page ${DRAWN}`, ".am-transport", ".am-code"],
    lacks: FLAWED,
    contexts: 1,
    baked: BakedClient.address("scene", PLAYED.id, "take"),
    check: async (page: Page, problems: string[]): Promise<void> => {
      await page.getByRole("tab", { name: /^Takes/ }).click();
      try {
        await page
          .locator(`.am-take-grid .am-take ${DRAWN}`)
          .nth(1)
          .waitFor({ state: "attached", timeout: COMPUTE_LIMIT });
      } catch {
        problems.push(
          "the second take was not computed when the takes were opened",
        );
      }
    },
  },
  {
    name: "a scene page under reduced motion renders as the server did",
    path: `scenes/${PLAYED.id}/`,
    shows: [`.am-scene-page ${DRAWN}`, ".am-transport"],
    lacks: FLAWED,
    reduced: true,
  },
  ...ENTITY_SCENES
    .map((scene: IScene): ICase => ({
      name: `entity scene ${scene.id} plays its baked take`,
      path: `scenes/${scene.id}/`,
      shows: [`.am-scene-page ${DRAWN}`, ".am-transport"],
      lacks: FLAWED,
      contexts: 1,
      baked: BakedClient.address("scene", scene.id, "take"),
      check: async (): Promise<void> => {
        if (MANIFEST.scenes[scene.id] === undefined)
          throw new Error(`The build did not bake ${scene.id}`);
      },
    })),
  ...(WAITING === undefined
    ? []
    : [
        {
          name: "a scene that waits shows what it waits on",
          path: `scenes/${WAITING.id}/`,
          shows: [
            ".am-scene-waiting",
            ...WAITING.needs.map(
              (issue: number): string => `.am-scene-waiting a[href$="/issues/${issue}"]`,
            ),
          ],
          lacks: [".am-scene-view"],
        },
      ]),
  {
    name: "archetypes draw their cards",
    path: "archetypes/",
    shows: [".am-object-card .am-object-view canvas", ".am-index-nav"],
    lacks: [".am-alert"],
    contexts: 1,
  },
  ...archetypeSmokeCases(),
  {
    name: "the motion catalogue shows its stills and opens a motion's page",
    path: "motions/",
    shows: [`.am-motion-card ${STILL("motions")}`, ".am-index-nav"],
    lacks: [],
    check: async (page: Page, problems: string[]): Promise<void> => {
      await page
        .getByRole("searchbox", { name: "Search motions" })
        .fill(MOTION.name);
      await page
        .getByRole("link", { name: new RegExp(`^${MOTION.name}\\b`) })
        .click();
      await page
        .locator(`.am-motion-page ${DRAWN}`)
        .waitFor({ state: "attached", timeout: COMPUTE_LIMIT });
      if (
        (await page.getByRole("heading", { name: MOTION.name }).count()) !== 1
      )
        problems.push(`the catalogue did not open ${MOTION.name}`);
    },
  },
  {
    name: "a motion's page plays its baked take and links its API entry",
    path: `motions/${MOTION.name}/`,
    shows: [`.am-scene-page ${DRAWN}`, `a[href$="${MOTION.api}"]`],
    lacks: FLAWED,
    contexts: 1,
    baked: BakedClient.address("motion", MOTION.name, "take"),
  },
  {
    name: "a motion named in the catalogue's fragment arrives at its page",
    path: `motions/#${MOTION.name}`,
    arrives: `motions/${MOTION.name}/`,
    shows: [".am-motion-name"],
    lacks: [],
  },
  {
    name: "a family's former page arrives at its section of the catalogue",
    path: `motions/${FAMILY}/`,
    arrives: `motions/#family-${FAMILY}`,
    shows: [`#family-${FAMILY}`],
    lacks: [],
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
    name: "the reference opens",
    path: "reference/motion/composing/",
    shows: ["article h1", "nav"],
    lacks: [],
  },
  {
    name: "the API reference opens an action's entry",
    path: MOTION.api.slice(1),
    shows: [`h1:has-text("${MOTION.expression.split(".").pop()}")`],
    lacks: [],
  },
  {
    name: "gallery shows baked examples and both catalogues",
    path: "gallery/",
    shows: [
      ".am-gallery-hub h1",
      '.am-gallery-nav a[href="/motions/"]',
      '.am-gallery-nav a[href="/archetypes/"]',
      `.am-gallery-hub .am-scene-card ${STILL("scenes")}`,
    ],
    lacks: ['a[href="/playground/"]', ".am-gallery-saved"],
    contexts: 1,
    check: hoverCard,
    baked: BakedClient.address("scene", HOVER_SCENE, "take"),
  },
  {
    name: "the former editor address opens the gallery",
    path: "playground/",
    arrives: "gallery/",
    shows: [".am-gallery-hub h1"],
    lacks: ["#am-pane-compose", ".am-gallery-saved"],
  },
  {
    name: "a legacy shared performance plays in the gallery on request",
    path: `playground/#c=${SAVED}`,
    arrives: `gallery/#c=${SAVED}`,
    shows: [".am-gallery-saved button"],
    lacks: ["#am-pane-compose"],
    contexts: 1,
    check: async (page: Page): Promise<void> => {
      await page.getByRole("button", { name: "Load saved take" }).click();
      await page
        .locator(`.am-gallery-saved ${DRAWN}`)
        .waitFor({ state: "attached", timeout: COMPUTE_LIMIT });
    },
  },
  {
    name: "a legacy shared performance plays without its missing action and names it",
    path: `playground/#c=${REFUSED}`,
    arrives: `gallery/#c=${REFUSED}`,
    shows: [".am-gallery-saved button"],
    lacks: ["#am-pane-compose"],
    check: async (page: Page): Promise<void> => {
      await page.getByRole("button", { name: "Load saved take" }).click();
      await page
        .locator(`.am-gallery-saved ${DRAWN}`)
        .waitFor({ state: "attached", timeout: COMPUTE_LIMIT });
      await page
        .locator(".am-gallery-saved .am-scene-findings")
        .filter({ hasText: MotionInventory.missingAction(UNKNOWN) })
        .waitFor({ state: "visible", timeout: COMPUTE_LIMIT });
    },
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
      let bakedStatus: number | undefined;
      if (each.baked !== undefined)
        page.on("response", (response) => {
          if (new URL(response.url()).pathname === each.baked)
            bakedStatus = response.status();
        });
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
      if (each.baked !== undefined && bakedStatus !== 200)
        problems.push(`${each.baked} did not load (HTTP ${bakedStatus ?? "unrequested"})`);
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
