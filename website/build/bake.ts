// Precompute the gallery's takes and posters before the website export.
//
//   pnpm run bake [--only <pattern>] [--review]
//                 [--take-timeout <seconds>] [--budget <seconds>]
//
// Use --review for 30 fps contact strips. The default is the gallery playback rate.
// The parent reuses verified results and assigns one take at a time to one
// monitored process. It retains completed results if a take fails and updates the
// gallery only after every selected scene plays and passes its checks. The
// report omits a copied trial's `base` refusal when the act starts in its scene
// from the required base. Other standalone refusals are reported. A full bake
// replaces the gallery; --only updates matches and retains current entries
// outside the selection.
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

import { initialBakeInputs, bakeModules } from "./bakeInputs";
import { BakeJobs } from "../src/baked/BakeJobs";
import { BakedManifest } from "../src/baked/BakedManifest";
import { BakedTake, SCENE_FPS, SCENES } from "@automovie/gallery";
import type { IScene, ITake } from "@automovie/gallery";
import { checkSceneTakes, sceneChecks } from "@automovie/gallery/checks";
import { TakeCompute } from "@automovie/gallery/compute";
import { FigurePoster } from "../src/baked/FigurePoster";
import type { IBakeJob } from "../src/baked/IBakeJob";
import type { IBakedManifest } from "../src/baked/IBakedManifest";
import { PropShapes } from "../src/baked/PropShapes";
import { bakeCache } from "./bakeCache";
import { orderBakeJobs } from "./orderBakeJobs";
import { serveBake } from "./bakeTakeProfile";
import {
  type BakeResult,
  readBakeCheck,
  readBakeResult,
  writeBakeCheck,
  writeBakeResult,
} from "./bakeResults";
import {
  type IBakeTask,
  type IBakeRun,
  runBake,
} from "./bakeSerial";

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
      if (!("track" in made) && made.kind === "error")
        throw new Error(made.stack ?? made.message);
      // Encoded once: the scene checks judge the decoded bytes the result
      // stores.
      encoding();
      operation = "encoding the gallery take";
      const encoded: Uint8Array | undefined =
        "track" in made ? BakedTake.encode(made) : undefined;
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
            { failure: sceneChecks.judge(check.take, admit(check.take), compiler) },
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
    if (run !== null && run.failures.length !== 0) {
      // The refusals the finished takes gave still print, so one run names
      // every take the gallery cannot publish.
      const report: IReport = reportResults(keyed, false);
      for (const failure of report.failures)
        console.error(`  scene check failed: ${failure}`);
      throw new Error(
        `Gallery unchanged: ${baked} new takes, ${describeRefusals(report)}, ${run.summary}, ${reused} reused results.`,
      );
    }
    publish(keyed, catalog, only !== null, `${sources}:${checks}:${fps}`);
  } finally {
    if (staged !== null) fs.rmSync(staged, { recursive: true, force: true });
  }
  console.log(
    `completed gallery bake in ${Math.round((Date.now() - started) / 1_000)} s`,
  );
}

/**
 * Read the verdicts and report each verified refusal. A copied trial's
 * `base` refusal is omitted when the trial plays in its scene.
 *
 * @param keyed The jobs.
 * @param complete Whether every job has a verified result, as a bake that
 *   publishes needs; otherwise a job without one, such as a failed take,
 *   prints nothing here.
 * @returns The refused takes and failed scene checks.
 * @throws Error When `complete` and a job has no verified result.
 */
function reportResults(
  keyed: readonly IKeyed[],
  complete: boolean,
): IReport {
  const report: IReport = { scenes: 0, trials: 0, failures: [], results: new Map() };
  for (const { job, key, check } of keyed) {
    let result: BakeResult | null | undefined = report.results.get(key);
    if (result === undefined) {
      result = readBakeResult(bakeCache.resultPath(RESULTS, key), key);
      if (result !== null) report.results.set(key, result);
    }
    if (result === null) {
      if (complete) throw new Error(`Missing verified result: ${job.id}`);
      continue;
    }
    if (result.type === "refusal") {
      if (BakeJobs.needsScene(job, result.kind)) continue;
      console.log(`  refused ${job.kind} ${job.id}: ${result.message}`);
      if (job.kind === "scene") ++report.scenes;
      else ++report.trials;
      continue;
    }
    if (check === null) continue;
    const verdict = readBakeCheck(
      bakeCache.checkPath(RESULTS, check.key),
      check.key,
    );
    if (verdict === null) {
      if (complete) report.failures.push(`Missing verified verdict: ${job.id}`);
    } else if (verdict.failure !== null)
      report.failures.push(`${job.id}: ${verdict.failure}`);
  }
  return report;
}

/** The refusals and named check failures among a bake's verified results. */
interface IReport {
  /**
   * Refused scene takes. Only a scene that plays is baked, so each is
   * unexpected.
   */
  scenes: number;

  /** Refused standalone motion trials, which publish as refusals. */
  trials: number;

  /** Failed or missing verdicts for scenes that returned playable takes. */
  failures: string[];

  /** Verified results already read and digest-checked for this report. */
  results: Map<string, BakeResult>;
}

/**
 * Describe the refusals beside the scenes set aside on purpose. A scene with
 * `refusedUntil` is never baked, so it is the only authored refusal.
 *
 * @param report The result of reading the baked jobs.
 * @returns The report's refusal clause.
 */
function describeRefusals(report: IReport): string {
  const authored: number = SCENES.filter(
    (scene: IScene): boolean => scene.refusedUntil !== undefined,
  ).length;
  return `${authored} scenes set aside with refusedUntil, ${report.scenes} unexpected scene refusals, ${report.trials} motion trial refusals`;
}

/* Resolve refusals and check failures before replacing output. The manifest is written last. */
function publish(
  keyed: readonly IKeyed[],
  catalog: readonly IBakeJob[],
  partial: boolean,
  inputs: string,
): void {
  const report: IReport = reportResults(keyed, true);
  console.log(describeRefusals(report));
  if (report.scenes !== 0 || report.failures.length !== 0)
    throw new Error(
      [
        `Verified results retained. Gallery unchanged. ${report.scenes} scenes refused unexpectedly and ${report.failures.length} failed their scene checks.`,
        ...report.failures,
      ].join("\n"),
    );

  const manifestPath: string = path.join(OUT, "manifest.json");
  const manifest: IBakedManifest = { format: "AMT1", inputs, scenes: {}, motions: {} };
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
    const decodedTakes: Map<string, ITake> = new Map();
    const posterCompiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      for (const { job, key } of keyed) {
        const result: BakeResult | undefined = report.results.get(key);
        if (result === undefined)
          throw new Error(`Missing verified result: ${job.id}`);
        const left: number = (remainingByKey.get(key) ?? 1) - 1;
        remainingByKey.set(key, left);
        if (result.type === "refusal") continue;
        let take: ITake | undefined = decodedTakes.get(key);
        if (take === undefined) {
          take = BakedTake.decode(new Uint8Array(zlib.gunzipSync(result.bytes)));
          if (left > 0) decodedTakes.set(key, take);
        } else if (left === 0) {
          decodedTakes.delete(key);
        }
        const folder: string = path.join(next, `${job.kind}s`);
        fs.writeFileSync(path.join(folder, `${job.id}.take`), result.bytes);
        fs.writeFileSync(
          path.join(folder, `${job.id}.svg`),
          FigurePoster.draw(take, {
            view: job.view,
            from: job.from,
            ghosts: job.kind === "scene" ? 3 : 5,
            window: job.kind === "scene" ? 1.6 : undefined,
            props: PropShapes.of(job.composition.objects ?? [], take, posterCompiler),
          }),
        );
        manifest[`${job.kind}s`][job.id] = {
          duration: take.duration,
          bytes: result.bytes.byteLength,
          composition: BakedManifest.hash(job.composition),
        };
      }
    } finally {
      posterCompiler.close();
    }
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
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
