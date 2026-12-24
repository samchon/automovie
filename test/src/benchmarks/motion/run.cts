import type { Browser, Page } from "playwright";

import type { IMotionRow } from "./IMotionRow.ts";
import type { IMotionWorkload } from "./IMotionWorkload.ts";
import type { presentation } from "./presentation.cts";

const { createRequire }: typeof import("node:module") = require("node:module");
const os: typeof import("node:os") = require("node:os");
const path: typeof import("node:path") = require("node:path");
const { parseArgs }: typeof import("node:util") = require("node:util");
const { nodeTarget }: typeof import("@automovie/config/node-target") = require(
  "@automovie/config/node-target",
);

const { loadSources }: {
  loadSources(
    sources: { root: string; benchmarkRoot: string; target: string },
  ): (
    specifier: string,
  ) => unknown;
} = require("./loadSources.cts");

interface IEsbuild {
  readonly version: string;
  build(options: {
    absWorkingDir: string;
    entryPoints: readonly string[];
    bundle: true;
    platform: "browser";
    target: string;
    write: false;
  }): Promise<{ outputFiles: readonly { text: string }[] }>;
}

/** A workload with the values its inputs take. */
interface IRun {
  readonly workload: IMotionWorkload;
  readonly chosen: IMotionWorkload.IInputs;
  readonly seed: number;
}

// Run one workload of `workloads/` over its inputs, one JSON line per result:
//   pnpm --filter @automovie/test exec node (Join-Path $PWD 'test/src/benchmarks/motion/run.cts') --workload cast --seed 307
// `--input name=v1,v2` replaces the values of an input and can be repeated.
// `--profile` samples the processor and `--counts` adds up the engine's own work.
// `--screen` plays the workload in Chrome, `--view` keeps one of its views and
// `--trace` also reads when Chrome presented the frames.
// AUTOMOVIE_BENCHMARK_SOURCE_ROOT names another checkout to measure.
const benchmarkRoot: string = path.resolve(__dirname, "../../../..");
const root: string = path.resolve(
  process.env.AUTOMOVIE_BENCHMARK_SOURCE_ROOT ?? benchmarkRoot,
);
const fromRunner: NodeJS.Require = createRequire(
  path.join(benchmarkRoot, "test/package.json"),
);

function print(stage: string, fields: object): void {
  console.log(JSON.stringify({ stage, ...fields }));
}

/** Print what stopped one input, so that the others still run. */
function printError(fields: object, error: unknown): void {
  process.exitCode = 1;
  print("error", {
    ...fields,
    message: error instanceof Error ? error.message : JSON.stringify(error),
  });
  console.error(error);
}

function readChosen(given: readonly string[]): IMotionWorkload.IInputs {
  return Object.fromEntries(given.map((text: string): [string, string[]] => {
    const match: RegExpExecArray | null = /^([a-zA-Z]+)=(.+)$/u.exec(text);
    if (match === null)
      throw new Error(`Expected --input name=value,value and not ${text}`);
    return [match[1]!, match[2]!.split(",")];
  }));
}

function readSeed(text: string): number {
  const seed: number = Number(text);
  if (!/^\d+$/u.test(text) || seed > 0xffffffff)
    throw new Error("Expected an unsigned 32-bit seed");
  return seed;
}

/** Load the version under test and return the work of every input. */
async function prepareInputs(
  { workload, chosen, seed }: IRun,
): Promise<() => Promise<void>> {
  const { expandInputs } = await import("./internal/expandInputs.ts");
  const { measure } = await import("./internal/measure.ts");
  const inputs: IMotionWorkload.IInput[] = expandInputs(
    workload.inputs,
    chosen,
  );
  const target: string = nodeTarget(path.join(benchmarkRoot, "test"));
  const load = measure((): unknown =>
    workload.load(
      loadSources({ root, benchmarkRoot, target }) as IMotionWorkload.IRead,
    ),
  );
  print("module-load", {
    workload: workload.name,
    seed,
    node: process.version,
    v8: process.versions.v8,
    esbuild: (fromRunner("esbuild") as IEsbuild).version,
    cpu: os.cpus()[0]?.model,
    ...load.timing,
  });
  return async (): Promise<void> => {
    for (const input of inputs)
      try {
        await workload.run(load.value, {
          input,
          seed,
          report: (reported: IMotionWorkload.IReport): void => {
            if (reported.outcome !== "measured") process.exitCode = 1;
            const row: IMotionRow = {
              ...reported,
              workload: workload.name,
              input,
            };
            print("row", row);
          },
        });
      } catch (error: unknown) {
        printError({ workload: workload.name, input }, error);
      }
  };
}

/** Play every input of the workload's page in Chrome. */
async function playInputs(
  { workload, chosen, seed }: IRun,
  { view: onlyView, trace }: { view: string | undefined; trace: boolean },
): Promise<void> {
  const { screen } = workload;
  if (screen === undefined)
    throw new Error(`${workload.name} has no page to play`);
  if (root !== benchmarkRoot)
    throw new Error("A page is played from the checkout of the benchmark");
  if (onlyView !== undefined && !screen.views.includes(onlyView))
    throw new Error(`${workload.name} has no view ${onlyView}. It has ${screen.views.join(", ")}.`);
  const { expandInputs } = await import("./internal/expandInputs.ts");
  const inputs: IMotionWorkload.IInput[] = expandInputs(screen.inputs, chosen);
  const { build }: IEsbuild = fromRunner("esbuild");
  const { chromium }: typeof import("playwright") = fromRunner("playwright");
  const browser: Browser = await chromium.launch({
    channel: "chrome",
    headless: false,
  });
  try {
    const bundle = await build({
      absWorkingDir: root,
      entryPoints: [path.join(__dirname, screen.entry)],
      bundle: true,
      platform: "browser",
      target: `chrome${browser.version().split(".")[0]}`,
      write: false,
    });
    for (const input of inputs)
      for (const view of onlyView === undefined ? screen.views : [onlyView]) {
        const shown = {
          workload: workload.name,
          input,
          seed,
          view,
          browser: browser.version(),
        };
        const page: Page = await browser.newPage({
          viewport: { width: 1920, height: 1080 },
          deviceScaleFactor: 1,
        });
        try {
          await page.setContent(
            "<!doctype html><title>Motion benchmark</title><body style='margin:0;overflow:hidden'><canvas style='display:block;width:1920px;height:1080px'></canvas></body>",
          );
          await page.addScriptTag({ content: bundle.outputFiles[0]!.text });
          const play = (): Promise<IMotionWorkload.IPlayed> => page.evaluate(
            (
              options: IMotionWorkload.IPlay,
            ): Promise<IMotionWorkload.IPlayed> => (globalThis as typeof globalThis & {
              playMotionWorkload(
                options: IMotionWorkload.IPlay,
              ): Promise<IMotionWorkload.IPlayed>;
            }).playMotionWorkload(options),
            { input, seed, view, warmup: 120 },
          );
          if (!trace) {
            print("browser", { ...shown, ...await play() });
            continue;
          }
          const { measurePresentation }: presentation = require(
            "./presentation.cts",
          );
          const { playback, ...presented } = await measurePresentation(
            page,
            play,
          );
          print("browser", { ...shown, traced: true, ...playback });
          const { renderer, softwareRenderer } = playback;
          print("browser-presentation", {
            ...shown,
            renderer,
            softwareRenderer,
            ...presented,
          });
        } catch (error: unknown) {
          printError(shown, error);
        } finally {
          await page.close();
        }
      }
  } finally {
    await browser.close();
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      workload: { type: "string", default: "cast" },
      input: { type: "string", multiple: true, default: [] },
      seed: { type: "string", default: "307" },
      profile: { type: "boolean", default: false },
      counts: { type: "boolean", default: false },
      screen: { type: "boolean", default: false },
      view: { type: "string" },
      trace: { type: "boolean", default: false },
    },
  });
  if (!values.screen && (values.trace || values.view !== undefined))
    throw new Error("--view and --trace apply to --screen");
  if (values.screen && (values.profile || values.counts))
    throw new Error("--profile and --counts apply to the work of this process");
  const { readWorkloads } = await import("./internal/readWorkloads.ts");
  const workloads: ReadonlyMap<string, IMotionWorkload> = await readWorkloads(
    path.join(__dirname, "workloads"),
  );
  const workload: IMotionWorkload | undefined = workloads.get(values.workload);
  if (workload === undefined)
    throw new Error(`Unknown workload ${values.workload}. There are ${[...workloads.keys()].join(", ")}.`);
  const run: IRun = {
    workload,
    chosen: readChosen(values.input),
    seed: readSeed(values.seed),
  };
  if (values.screen) {
    await playInputs(run, { view: values.view, trace: values.trace });
    return;
  }
  const { countWork } = await import("./internal/countWork.ts");
  const { recordCpuProfile } = await import("./internal/recordCpuProfile.ts");
  const { summarizeCpuProfile } = await import(
    "./internal/summarizeCpuProfile.ts"
  );
  const work: () => Promise<void> = await prepareInputs(run);
  const counter = values.counts ? countWork() : undefined;
  if (values.profile)
    print("cpu-profile", {
      workload: workload.name,
      ...summarizeCpuProfile(await recordCpuProfile(work), [root, benchmarkRoot]),
    });
  else await work();
  if (counter !== undefined)
    print("work-counts", { workload: workload.name, counts: counter.read() });
}

main().catch((error: unknown): void => printError({}, error));
