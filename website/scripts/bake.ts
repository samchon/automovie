// Precompute the gallery's takes and posters before the website export.
//
//   pnpm run bake [--only <pattern>] [--review]
//                 [--take-timeout <seconds>] [--budget <seconds>]
//
// Use --review for 30 fps contact strips. The default is the gallery playback rate.
// The parent reuses verified results and assigns one take at a time to one
// monitored process. The gallery gets every take that can be drawn. A take that
// does not play as declared is written as it is drawn, carrying what is wrong
// with it, and the report prints that and every failed scene check. Neither
// changes the exit code: `pnpm run scenes` is the gate that fails on them. The
// bake exits 1 only when a process or a still failed, after writing the rest. A
// copied trial that lacks the `base` its scene gives the act is left to that
// scene and not reported. A full bake replaces the gallery; --only updates
// matches and retains current entries outside the selection.
//
// The first take of a scene `pnpm run scenes` plays is also judged by the
// named scene checks while its process still holds the performance. The verdict
// is kept beside the take under a key of the take's inputs and the checks'
// sources, so the scene checks read it instead of playing the take again.
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePerformanceReader } from "@automovie/interface";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

import { initialBakeInputs, bakeModules } from "../src/baked/bakeInputs";
import { BakeJobs } from "../src/baked/BakeJobs";
import { BakedManifest } from "../src/baked/BakedManifest";
import { bakeLeadIn } from "../src/baked/bakeLeadIn";
import { BakedTake, playgroundRefusal, SCENE_FPS } from "@automovie/gallery";
import type { IPlaygroundRefusal, ITake } from "@automovie/gallery";
import { checkSceneTakes, sceneChecks } from "@automovie/gallery/checks";
import { TakeCompute } from "@automovie/gallery/compute";
import type { IBakeJob } from "../src/baked/IBakeJob";
import type { IBakedManifest } from "../src/baked/IBakedManifest";
import { bakeCache } from "../src/baked/bakeCache";
import { drawBakeStill } from "../src/baked/drawBakeStill";
import { orderBakeJobs } from "../src/baked/orderBakeJobs";
import { serveBake } from "../src/baked/bakeTakeProfile";
import {
  type BakeResult,
  readBakeCheck,
  readBakeResult,
  writeBakeCheck,
  writeBakeResult,
} from "../src/baked/bakeResults";
import {
  type IBakeTask,
  type IBakeRun,
  runBake,
} from "../src/baked/bakeSerial";

const SITE: string = path.resolve(__dirname, "..");
const CACHE: string = bakeCache.DIRECTORY;
const RESULTS: string = bakeCache.RESULTS;
// A qualification run can keep its generated gallery apart from the normal
// website output.
const DEFAULT_OUT: string = path.join(SITE, "public", "baked");
const OUT: string = path.resolve(
  process.env.AUTOMOVIE_BAKE_OUTPUT ?? DEFAULT_OUT,
);

/**
 * One job of a child process: the composition and the cache key it is stored
 * under.
 */
interface IChildJob extends IBakeTask {
  /** Samples per second, part of the result key. */
  fps: number;

  /** What is performed. */
  composition: IBakeJob["composition"];

  /** The published scene takes sharing this composition. */
  checks: IChildJob.ICheck[];
}
namespace IChildJob {
  /** Which played take the scene checks judge, and the key of the verdict. */
  export interface ICheck {
    /** The take, as `scenes` lists it. */
    take: checkSceneTakes.ITakeJob;

    /** The verdict's key. */
    key: string;
  }
}

/** A job with the cache key its take is kept under. */
interface IKeyed {
  /** The job. */
  job: IBakeJob;

  /** The cache key. */
  key: string;

  /** The scene checks' judgement of the take, if `scenes` plays it. */
  check: IChildJob.ICheck | null;
}

/** Byte cap for the resident child compiler's SIEVE memo cache across takes. */
const CHILD_COMPILER_CAPACITY: number = 256 * 1024 * 1024;

function child(staged: string, takeTimeout: number): void {
  // Reuse one byte-bounded compiler across sequential takes in this resident
  // child so shared human bodies and stock archetypes are compiled once instead
  // of rebuilt for every take, while SIEVE eviction bounds retained memory.
  let compiler: AutoMovieCompiler = new AutoMovieCompiler({
    capacity: CHILD_COMPILER_CAPACITY,
  });
  process.once("exit", (): void => {
    compiler.close();
  });
  serveBake<IChildJob>(takeTimeout, (job, encoding) => {
    let operation: string = "preparing the gallery take";
    try {
      let performance: IAutoMoviePerformanceReader | undefined;
      const made: ReturnType<typeof TakeCompute.take> = TakeCompute.take(
        job.composition,
        job.fps,
        job.checks.length === 0
          ? undefined
          : (built: IAutoMoviePerformanceReader | undefined): void => {
              performance = built;
            },
        undefined,
        undefined,
        undefined,
        compiler,
      );
      const shown: ITake | null = "track" in made ? made : made.take;
      if (shown === null && !("track" in made) && made.kind === "error")
        throw new Error(made.stack ?? made.message);
      // Encoded once: the scene checks judge the decoded bytes the result
      // stores.
      encoding();
      operation = "encoding the gallery take";
      const encoded: Uint8Array | undefined =
        shown === null ? undefined : BakedTake.encode(shown);
      operation = "judging the gallery take";
      if (job.checks.length !== 0) {
        const admit: ReturnType<typeof checkSceneTakes.prepareAdmission> =
          checkSceneTakes.prepareAdmission(
            job.composition,
            made,
            performance,
            encoded,
          );
        for (const check of job.checks)
          writeBakeCheck(
            bakeCache.checkPath(staged, check.key),
            check.key,
            { failure: sceneChecks.judge(compiler, check.take, admit(check.take)) },
          );
      }
      operation = "storing the gallery take";
      if (encoded !== undefined)
        writeBakeResult(
          bakeCache.resultPath(staged, job.key),
          job.key,
          "take",
          zlib.gzipSync(encoded, { level: 9 }),
        );
      else
        writeBakeResult(
          bakeCache.resultPath(staged, job.key),
          job.key,
          "refusal",
          Buffer.from(JSON.stringify(made)),
        );
      return undefined;
    } catch (error) {
      compiler.close();
      compiler = new AutoMovieCompiler({ capacity: CHILD_COMPILER_CAPACITY });
      if (error instanceof Error) throw error;
      throw new Error(TakeCompute.describeThrown(error, operation));
    }
  });
}

function wholeOption(
  argv: readonly string[],
  flag: string,
  fallback: number,
  maximum: number,
): number {
  const at: number = argv.indexOf(flag);
  if (at === -1) return fallback;
  const value: number = Number(argv[at + 1]);
  if (!Number.isInteger(value) || value < 1 || value > maximum)
    throw new Error(`${flag} requires an integer between 1 and ${maximum}`);
  return value;
}

async function main(): Promise<void> {
  const argv: string[] = process.argv.slice(2);
  if (argv[0] === "--child") return child(argv[1]!, Number(argv[2]));
  const fps: number = argv.includes("--review") ? 30 : SCENE_FPS;
  const selection: number = argv.indexOf("--only");
  if (selection !== -1 && argv[selection + 1] === undefined)
    throw new Error("--only requires a take pattern");
  const only: RegExp | null =
    selection === -1 ? null : new RegExp(argv[selection + 1]!);
  const durationLimit: number = Math.floor(2_147_483_647 / 1_000);
  const takeTimeout: number =
    1_000 * wholeOption(argv, "--take-timeout", 120, durationLimit);
  const totalTimeout: number =
    1_000 * wholeOption(argv, "--budget", 1_800, durationLimit);

  fs.mkdirSync(RESULTS, { recursive: true });
  const started: number = Date.now();
  const inputs: bakeCache.IInputs = bakeCache.select(initialBakeInputs!);
  const { sources, checks }: bakeCache.IInputs = inputs;
  const played: Set<string> = new Set(sceneChecks.PLAYED);
  const catalog: IBakeJob[] = BakeJobs.list();
  const jobs: IBakeJob[] = catalog.filter(
    (job: IBakeJob): boolean =>
      only === null || only.test(`${job.kind} ${job.id}`),
  );
  if (jobs.length === 0) throw new Error("No take matches --only");
  const keyed: IKeyed[] = jobs.map((job: IBakeJob): IKeyed => {
    const key: string = bakeCache.take(sources, job.composition, fps);
    // A scene job performs its scene's first take.
    const take: checkSceneTakes.ITakeJob | undefined =
      job.kind === "scene" && played.has(job.id)
        ? checkSceneTakes.list([job.id])[0]
        : undefined;
    return {
      job,
      key,
      check:
        take === undefined
          ? null
          : { take, key: bakeCache.check(key, checks, take) },
    };
  });

  // A full bake knows every current key. Results and verdicts under other keys
  // are unreachable from these sources, so a failed run does not save them
  // again.
  if (only === null) {
    const used: Set<string> = new Set(
      keyed.flatMap(({ key, check }: IKeyed): string[] => [
        `${key}.result`,
        ...(check === null ? [] : [`${check.key}.check`]),
      ]),
    );
    for (const file of fs.readdirSync(RESULTS))
      if (/^[a-f0-9]{64}\.(?:result|check)$/u.test(file) && !used.has(file))
        fs.unlinkSync(path.join(RESULTS, file));
  }

  // A composition plays once even when several published jobs need it. Each
  // scene take has its own verdict, since its readings are scene-specific.
  const grouped: Map<string, IChildJob> = new Map();
  for (const { job, key, check } of keyed) {
    let childJob: IChildJob | undefined = grouped.get(key);
    if (childJob === undefined) {
      childJob = {
        key,
        fps,
        id: `${job.kind} ${job.id}`,
        composition: job.composition,
        checks: [],
      };
      grouped.set(key, childJob);
    }
    if (check !== null) childJob.checks.push(check);
  }
  const missing: IChildJob[] = orderBakeJobs(
    [...grouped.values()].filter(
      ({ key, checks }: IChildJob): boolean =>
        readBakeResult(bakeCache.resultPath(RESULTS, key), key) === null ||
        checks.some((check): boolean =>
          readBakeCheck(bakeCache.checkPath(RESULTS, check.key), check.key) === null,
        ),
    ),
  );
  const reused: number = grouped.size - missing.length;
  const modules: Buffer | undefined = bakeModules!(missing.length);
  console.log(
    `${jobs.length} takes from ${grouped.size} compositions: ${reused} cached results, ${missing.length} to compute in order`,
  );

  const staged: string | null = missing.length === 0
    ? null
    : fs.mkdtempSync(path.join(CACHE, "working-"));
  const accepted: IChildJob[] = [];
  let baked: number = 0;
  try {
    const run: IBakeRun | null = staged === null
      ? null
      : await runBake({
          args: [__filename, "--child", staged, String(takeTimeout)],
          modules,
          jobs: missing,
          startupTimeout: 5 * 60_000,
          takeTimeout,
          totalTimeout,
          report: (line: string): void => console.log(line),
          accept: (job: IChildJob): "baked" | "refused" => {
            const { key, checks } = job;
            const result = readBakeResult(bakeCache.resultPath(staged, key), key);
            if (result === null)
              throw new Error("missing or corrupt process result");
            for (const check of checks)
              if (
                readBakeCheck(
                  bakeCache.checkPath(staged, check.key),
                  check.key,
                ) === null
              )
                throw new Error(`missing or corrupt process verdict for ${check.take.id}`);
            accepted.push(job);
            if (result.type === "take") ++baked;
            return result.type === "take" ? "baked" : "refused";
          },
        });

    // A resident child may load modules after the parent selects a key.
    // Retain and publish results only while the key still matches the sources.
    bakeCache.assertCurrent(initialBakeInputs!, inputs);
    if (staged !== null)
      for (const { key, checks } of accepted) {
        fs.renameSync(
          bakeCache.resultPath(staged, key),
          bakeCache.resultPath(RESULTS, key),
        );
        for (const check of checks)
          fs.renameSync(
            bakeCache.checkPath(staged, check.key),
            bakeCache.checkPath(RESULTS, check.key),
          );
      }
    const faults: number = publish(
      keyed, catalog, only !== null, `${sources}:${checks}:${fps}`,
    );
    if (run !== null)
      console.log(`${baked} new takes, ${run.summary}, ${reused} reused results`);
    if (faults !== 0 || (run !== null && run.failures.length !== 0))
      process.exitCode = 1;
  } finally {
    if (staged !== null) fs.rmSync(staged, { recursive: true, force: true });
  }
  console.log(
    `completed gallery bake in ${Math.round((Date.now() - started) / 1_000)} s`,
  );
}

/** How many of a bake's jobs the gallery does not show as declared. */
interface IReport {
  /** Takes written as they are drawn, with what is wrong with them. */
  flawed: number;

  /** Jobs whose composition has nothing to draw. */
  undrawn: number;

  /** Takes that fail a named scene check. */
  failed: number;

  /** Jobs without a result, a verdict or a still, as a failed process leaves them. */
  faults: number;
}

/**
 * Replace the gallery by every take that can be drawn, and print what is wrong
 * with each. The manifest is written last.
 *
 * @param keyed The baked jobs.
 * @param catalog Every job, whose current entries a partial bake retains.
 * @param partial Whether the jobs are a selection of the catalog.
 * @param inputs The identity of the sources, the checks and the rate.
 * @returns How many jobs lack a result, a verdict or a still.
 * @throws {Error} When no job left anything to show, or the files cannot be
 *   replaced; the gallery is then unchanged.
 */
function publish(
  keyed: readonly IKeyed[],
  catalog: readonly IBakeJob[],
  partial: boolean,
  inputs: string,
): number {
  const report: IReport = { flawed: 0, undrawn: 0, failed: 0, faults: 0 };
  const manifestPath: string = path.join(OUT, "manifest.json");
  const manifest: IBakedManifest = { format: BakedManifest.FORMAT, inputs, scenes: {}, motions: {} };
  const previous: IBakedManifest | undefined =
    partial && fs.existsSync(manifestPath)
      ? (JSON.parse(fs.readFileSync(manifestPath, "utf8")) as IBakedManifest)
      : undefined;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const stage: string = fs.mkdtempSync(
    path.join(path.dirname(OUT), ".gallery-"),
  );
  const next: string = path.join(stage, "next");
  let keepRecovery: boolean = false;
  try {
    fs.mkdirSync(path.join(next, "scenes"), { recursive: true });
    fs.mkdirSync(path.join(next, "motions"), { recursive: true });
    if (previous?.format === manifest.format && previous.inputs === inputs) {
      const selected: Set<IBakeJob> = new Set(keyed.map(({ job }) => job));
      for (const job of catalog) {
        if (selected.has(job)) continue;
        const kind: "scenes" | "motions" = `${job.kind}s`;
        const entry: IBakedManifest.IEntry | undefined = previous[kind][job.id];
        if (
          entry === undefined ||
          entry.composition !== BakedManifest.hash(job.composition)
        )
          continue;
        const take: string = path.join(OUT, kind, `${job.id}.take`);
        const poster: string = path.join(OUT, kind, `${job.id}.svg`);
        if (!fs.existsSync(take) || !fs.existsSync(poster)) continue;
        fs.copyFileSync(take, path.join(next, kind, `${job.id}.take`));
        fs.copyFileSync(poster, path.join(next, kind, `${job.id}.svg`));
        manifest[kind][job.id] = entry;
      }
    }
    const remainingByKey: Map<string, number> = new Map();
    for (const { key } of keyed)
      remainingByKey.set(key, (remainingByKey.get(key) ?? 0) + 1);
    const shared: Map<string, IDecoded> = new Map();
    const posterCompiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      for (const { job, key, check } of keyed) {
        const name: string = `${job.kind} ${job.id}`;
        const left: number = (remainingByKey.get(key) ?? 1) - 1;
        remainingByKey.set(key, left);
        let result: IDecoded | undefined = shared.get(key);
        if (result === undefined) {
          result = decode(readBakeResult(bakeCache.resultPath(RESULTS, key), key));
          if (left > 0) shared.set(key, result);
        } else if (left === 0) shared.delete(key);
        const { take, flaw, bytes } = result;
        if (flaw !== null && BakeJobs.needsScene(job, flaw.kind)) continue;
        if (take === null) {
          if (flaw === null) {
            ++report.faults;
            console.error(`  no result: ${name}`);
          } else {
            ++report.undrawn;
            console.error(`  nothing to draw: ${name}: ${flaw.message}`);
          }
          continue;
        }
        if (flaw !== null) {
          ++report.flawed;
          console.error(`  drawn with errors: ${name}: ${flaw.message}`);
        }
        if (check !== null) {
          const verdict = readBakeCheck(
            bakeCache.checkPath(RESULTS, check.key),
            check.key,
          );
          if (verdict === null) {
            ++report.faults;
            console.error(`  no scene verdict: ${name}`);
          } else if (verdict.failure !== null) {
            ++report.failed;
            console.error(`  scene check failed: ${name}: ${verdict.failure}`);
          }
        }
        let still: string;
        try {
          still = drawBakeStill(job, take, posterCompiler);
        } catch (error: unknown) {
          ++report.faults;
          console.error(
            `  no still: ${name}: ${TakeCompute.describeThrown(error, "drawing the still")}`,
          );
          continue;
        }
        const folder: string = path.join(next, `${job.kind}s`);
        fs.writeFileSync(path.join(folder, `${job.id}.take`), bytes);
        fs.writeFileSync(path.join(folder, `${job.id}.svg`), still);
        manifest[`${job.kind}s`][job.id] = {
          duration: take.duration,
          from: bakeLeadIn(job, take),
          bytes: bytes.byteLength,
          composition: BakedManifest.hash(job.composition),
        };
      }
    } finally {
      posterCompiler.close();
    }
    const { flawed, undrawn, failed, faults }: IReport = report;
    console.log(
      `${flawed} takes drawn with errors, ${undrawn} jobs with nothing to draw, ${failed} takes failing their scene checks, ${faults} jobs without a result, verdict or still`,
    );
    if (
      Object.keys(manifest.scenes).length === 0 &&
      Object.keys(manifest.motions).length === 0
    )
      throw new Error("Gallery unchanged: no job left a take to show");
    fs.writeFileSync(
      path.join(next, "manifest.json"),
      JSON.stringify(manifest),
    );
    bakeCache.assertLoaded(initialBakeInputs!);
    const backup: string = path.join(stage, "previous");
    const previousExists: boolean = fs.existsSync(OUT);
    if (previousExists) {
      // Older interrupted bakes may have left the normal output without a
      // manifest. An explicitly supplied directory needs its bake identity.
      if (
        !fs.lstatSync(OUT).isDirectory() ||
        (OUT !== DEFAULT_OUT && !fs.existsSync(manifestPath))
      )
        throw new Error(`Gallery output is not a previous bake: ${OUT}`);
      fs.renameSync(OUT, backup);
    }
    try {
      fs.renameSync(next, OUT);
    } catch (error) {
      if (previousExists)
        try {
          fs.renameSync(backup, OUT);
        } catch (rollback) {
          keepRecovery = true;
          throw new AggregateError(
            [error, rollback],
            `Gallery replacement failed. Previous output remains at ${backup}.`,
          );
        }
      throw error;
    }
  } finally {
    if (!keepRecovery) fs.rmSync(stage, { recursive: true, force: true });
  }
  console.log(
    `baked ${Object.keys(manifest.scenes).length} scenes and ${Object.keys(manifest.motions).length} motions`,
  );
  return report.faults;
}

/** A verified result as the gallery publishes it. */
interface IDecoded {
  /** What is drawn, or null when nothing is. */
  take: ITake | null;

  /** What is wrong with it, or null when nothing is. */
  flaw: Pick<IPlaygroundRefusal, "kind" | "message"> | null;

  /** The take's stored bytes. */
  bytes: Buffer;
}

/** Read what a verified result draws and what is wrong with it. */
function decode(result: BakeResult | null): IDecoded {
  const bytes: Buffer = result?.type === "take" ? result.bytes : Buffer.alloc(0);
  if (result === null || result.type === "refusal") return { take: null, flaw: result, bytes };
  const take: ITake = BakedTake.decode(new Uint8Array(zlib.gunzipSync(bytes)));
  const errors = take.errors ?? [];
  return {
    take,
    flaw: errors.length === 0 ? null : playgroundRefusal(errors, take.warnings),
    bytes,
  };
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
