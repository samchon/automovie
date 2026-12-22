// Check every take of every composed scene a page publishes.
//
//   pnpm run scenes [--budget <seconds>]
//
// Plays every take of every scene with a composition, but those set aside, in
// Node through the gallery, then reads the displayed contacts, props
// and refusals the named checks pin: the office switch and
// lamp, Fall and Rise's recovery and hip hold, Farewell's kisses and hand
// meetings, the Tourists camera, the screwdriver's tip, the low five, the
// vehicles' seats, controls and treads, and the playground's cue tracks. No
// browser is involved, so this runs anywhere the packages build; CI runs it
// after the smoke test.
//
// Every take, with the named checks' readings of it, and every check's probe
// runs once in order. The monitor reports stalled jobs before the CI step ends.
//
// A scene's first take is also a gallery take. When the bake already played it
// from the same inputs, it judged it with these same checks and kept the
// verdict under a key of the take's composition, the sources it ran and the
// checks' sources, so that take is read from the bake instead of played again.
// A take also reuses a successful verdict from an earlier scene check with
// the same inputs. Any take without either verdict plays here.
//
// A scene marked `refusedUntil` is set aside until its issue lands the missing
// command it needs, so none of its takes plays here or in the bake, and a
// named check's reading of it waits with it. Its mark must still name an open
// issue of the repository: a closed issue or a pull request files nothing, so
// it sets nothing aside, and lifting it plays the scene and its readings again.
// The issues named by a planned scene and every missing command must also
// stay open while a scene still depends on them.
import { AutoMovieCompiler } from "@automovie/compiler";
import fs from "node:fs";
import path from "node:path";

import { initialBakeInputs, bakeModules } from "./bakeInputs";
import { bakeCache } from "./bakeCache";
import { type IBakeCheck, readBakeCheck, writeBakeCheck } from "./bakeResults";
import { orderBakeJobs } from "./orderBakeJobs";
import { serveBake } from "./bakeTakeProfile";
import {
  type IBakeTask,
  type IBakeRun,
  runBake,
} from "./bakeSerial";
import { SCENE_FPS, SCENES } from "@automovie/gallery";
import type { IPlaygroundComposition, IScene } from "@automovie/gallery";
import { MISSING_COMMANDS, checkSceneTakes, sceneChecks } from "@automovie/gallery/checks";
import { SceneStatus } from "@automovie/gallery/compute";

/** One job: a take of a played scene or a named check. */
type ISceneJob = ISceneJob.ITake | ISceneJob.ICheck;
namespace ISceneJob {
  /** A take of a played scene. */
  export interface ITake extends IBakeTask {
    kind: "take";
    take: checkSceneTakes.ITakeJob;
    composition: IPlaygroundComposition;
    checkKey: string;
  }

  /** A named check's probe, by the check's place in `CHECKS`. */
  export interface ICheck extends IBakeTask {
    kind: "check";
    index: number;
  }
}

/** Byte cap for the resident child compiler's SIEVE memo cache across scene checks. */
const CHILD_COMPILER_CAPACITY: number = 256 * 1024 * 1024;

function child(takeTimeout: number): void {
  // Reuse one byte-bounded compiler across sequential scene takes so shared
  // human bodies and stock archetypes compile once per resident worker.
  let compiler: AutoMovieCompiler = new AutoMovieCompiler({
    capacity: CHILD_COMPILER_CAPACITY,
  });
  process.once("exit", (): void => {
    compiler.close();
  });
  serveBake<ISceneJob>(takeTimeout, (job, encoding) => {
    let failure: string | null;
    try {
      if (job.kind === "take")
        failure = sceneChecks.judge(
          job.take,
          checkSceneTakes.play(job.take, job.composition, undefined, compiler),
        );
      else {
        sceneChecks.CHECKS[job.index]!.probe!();
        failure = null;
      }
    } catch (error: unknown) {
      compiler.close();
      compiler = new AutoMovieCompiler({ capacity: CHILD_COMPILER_CAPACITY });
      failure = sceneChecks.reason(error);
    }
    encoding();
    return failure;
  });
}

/** Retain completed scene takes after the parent verifies source identity. */
function retainSceneChecks(
  takes: readonly ISceneJob.ITake[],
  accepted: readonly string[],
): void {
  const directory: string = bakeCache.SCENE_CHECKS;
  fs.mkdirSync(directory, { recursive: true });
  const used: Set<string> = new Set(takes.map(({ checkKey }) => `${checkKey}.check`));
  for (const file of fs.readdirSync(directory))
    if (/^[a-f0-9]{64}\.check$/u.test(file) && !used.has(file))
      fs.unlinkSync(path.join(directory, file));
  if (accepted.length === 0) return;
  const staged: string = fs.mkdtempSync(path.join(bakeCache.DIRECTORY, "scene-checks-"));
  try {
    for (const key of accepted) {
      const file: string = bakeCache.checkPath(staged, key);
      writeBakeCheck(file, key, { failure: null });
      fs.renameSync(file, bakeCache.checkPath(directory, key));
    }
  } finally {
    fs.rmSync(staged, { recursive: true, force: true });
  }
}

/**
 * Why a scene's declared dependency tracks no limit, or null when it names an open
 * issue of the repository. The request carries `GITHUB_TOKEN` when CI gives
 * it, since an anonymous runner shares 60 requests an hour per address.
 *
 * @param repo The repository that owns the dependency.
 * @param issue The declared issue number.
 * @param token An optional runner credential for reading issues.
 * @returns The reason, or null for an open issue.
 */
async function untrackedIssue(repo: string, issue: number, token: string | undefined): Promise<string | null> {
  const response: Response = await fetch(
    `https://api.github.com/repos/${repo}/issues/${issue}`,
    {
      headers: {
        accept: "application/vnd.github+json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
    },
  );
  if (!response.ok)
    throw new Error(`GitHub answered ${response.status} for issue #${issue}`);
  return SceneStatus.untracked(
    issue,
    (await response.json()) as SceneStatus.IIssue,
  );
}

/**
 * The repository's `owner/name`: the one CI runs in, or else the one this
 * package declares.
 */
function repository(): string {
  const running: string | undefined = process.env.GITHUB_REPOSITORY;
  if (running !== undefined) return running;
  const declared: { repository: { url: string } } = JSON.parse(
    fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf8"),
  ) as { repository: { url: string } };
  return new URL(declared.repository.url).pathname.replace(/^\/|\.git$/g, "");
}

async function main(): Promise<void> {
  if (process.argv[2] === "--child")
    return child(Number(process.argv[3]));
  // `--budget <seconds>` bounds the queue, so it ends inside the step that
  // runs it and the failures below still print; eight minutes by default.
  const limit: number = process.argv.indexOf("--budget");
  const budget: string = limit === -1 ? "480" : (process.argv[limit + 1] ?? "");
  if (/^[1-9][0-9]*$/.test(budget) === false)
    throw new Error("--budget requires a whole number of seconds");
  const started: number = performance.now();
  const inputs: bakeCache.IInputs = bakeCache.select(initialBakeInputs!);
  const { sources, checks }: bakeCache.IInputs = inputs;
  const takes: ISceneJob.ITake[] = checkSceneTakes
    .list(sceneChecks.PLAYED)
    .map(
      (take: checkSceneTakes.ITakeJob): ISceneJob.ITake => {
        const composition: IPlaygroundComposition = checkSceneTakes.compose(take);
        return {
          kind: "take",
          key: `take ${take.id} ${take.index}`,
          id: `${take.id} "${take.label}"`,
          take,
          composition,
          checkKey: bakeCache.check(
            bakeCache.take(sources, composition, SCENE_FPS),
            checks,
            take,
          ),
        };
      },
    );
  if (takes.length === 0) throw new Error("The scene catalog has no take to check");
  // A reading of a take no job plays would pass without running, unless its
  // scene is set aside, where it waits for the mark to lift.
  const marked: Set<string> = new Set(sceneChecks.MARKED);
  let waiting: number = 0;
  for (const { name, readers } of sceneChecks.CHECKS)
    for (const { scene, takes: read } of readers)
      for (const index of read)
        if (marked.has(scene)) ++waiting;
        else if (
          takes.some(
            ({ take }: ISceneJob.ITake): boolean =>
              take.id === scene && take.index === index,
          ) === false
        )
          throw new Error(`${name} reads ${scene} take ${index}, never played`);

  // The bake's verdicts, each found only under the key of this very take,
  // these sources and these checks.
  const failed: string[] = [];
  const remaining: ISceneJob.ITake[] = [];
  let judged: number = 0;
  let retained: number = 0;
  for (const job of takes) {
    const verdict: IBakeCheck | null = readBakeCheck(
      bakeCache.checkPath(bakeCache.RESULTS, job.checkKey),
      job.checkKey,
    );
    if (verdict === null) {
      const previous: IBakeCheck | null = readBakeCheck(
        bakeCache.checkPath(bakeCache.SCENE_CHECKS, job.checkKey),
        job.checkKey,
      );
      if (previous?.failure === null) {
        ++retained;
        console.log(`  reused successful scene check for ${job.id}`);
      } else remaining.push(job);
      continue;
    }
    ++judged;
    console.log(`  judged ${job.id} by the bake`);
    if (verdict.failure !== null)
      failed.push(`FAIL ${job.id}: ${verdict.failure}`);
  }
  const orderedRemaining: ISceneJob.ITake[] = orderBakeJobs(
    remaining,
    (job: ISceneJob.ITake): string => job.take.id,
  );
  const jobs: ISceneJob[] = [
    ...sceneChecks.CHECKS.flatMap(
      (
        { name, probe }: sceneChecks.ICheck,
        index: number,
      ): ISceneJob.ICheck[] =>
        probe === null
          ? []
          : [{ kind: "check", key: `check ${index}`, id: name, index }],
    ),
    ...orderedRemaining,
  ];
  console.log(
    `${takes.length} takes: ${judged} judged by the bake, ${retained} verified scene results reused, ${remaining.length} to play; ${marked.size} marked scenes and ${waiting} readings of them set aside`,
  );
  // The slowest job played locally, one take of Victory Lap with a low five
  // and its readings, took about 90 s; five minutes leave room for a slower
  // runner.
  const takeTimeout: number = 5 * 60_000;
  const accepted: string[] = [];
  const { failures }: IBakeRun = await runBake({
    args: [__filename, "--child", String(takeTimeout)],
    modules: bakeModules!(jobs.length),
    jobs,
    startupTimeout: 2 * 60_000,
    takeTimeout,
    totalTimeout: Number(budget) * 1_000,
    accept: (job: ISceneJob, { verdict }): "baked" | "refused" => {
      if (verdict === null) {
        if (job.kind === "take") accepted.push(job.checkKey);
        return "baked";
      }
      if (typeof verdict !== "string" || verdict.length === 0)
        throw new Error("The scene process completed without a verdict");
      failed.push(`FAIL ${job.id}: ${verdict}`);
      return "refused";
    },
    report: (line: string): void => console.log(line),
  });
  const references = [
    ...SCENES.flatMap((scene: IScene) => {
      if (scene.composition === null)
        return scene.needs.map((issue) => ({ subject: scene.id, field: "planned dependency", issue }));
      return scene.refusedUntil === undefined ? [] : [{
        subject: scene.id, field: "refusedUntil mark", issue: scene.refusedUntil,
      }];
    }),
    ...Object.entries<number>(MISSING_COMMANDS).map(([subject, issue]) => ({
      subject, field: "missing command", issue,
    })),
  ];
  // One request per issue, however many scenes name it.
  const issues: Set<number> = new Set(references.map(({ issue }) => issue));
  const repo: string = repository();
  const token: string | undefined = process.env.GITHUB_TOKEN;
  const verdicts: Map<number, string | null> = new Map(await Promise.all(
    [...issues].map(async (issue): Promise<[number, string | null]> => {
      try {
        return [issue, await untrackedIssue(repo, issue, token)];
      } catch (error: unknown) {
        return [issue, sceneChecks.reason(error)];
      }
    }),
  ));
  for (const { subject, field, issue } of references) {
    const cause: string | null = verdicts.get(issue)!;
    if (cause !== null) failed.push(`FAIL ${subject} ${field} #${issue}: ${cause}`);
  }
  for (const line of failed) console.error(line);
  for (const { job, type, stage, message } of failures)
    console.error(`FAIL ${job.id} (${type} at ${stage}): ${message}`);
  bakeCache.assertCurrent(initialBakeInputs!, inputs);
  retainSceneChecks(takes, accepted);
  const total: number = jobs.length + judged + retained + references.length;
  const passed: number = total - failed.length - failures.length;
  console.log(
    `${passed} of ${total} jobs passed in ${Math.round((performance.now() - started) / 1000)} s`,
  );
  if (passed !== total) process.exitCode = 1;
  else
    console.log(
      `${sceneChecks.PLAYED.length} scenes played every take. ${references.length} scene and command dependencies name open issues.`,
    );
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
