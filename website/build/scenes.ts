// Check every take of every composed scene.
//
//   pnpm run scenes [--jobs <n>] [--shard <k>/<n>]
//
// Plays every take of each scene with a composition in Node the way the take
// worker does, then reads the displayed contacts, props and refusals the named
// checks watch: the office switch and lamp, Fall and Rise's recovery and hip
// hold, Farewell's kisses and hand meetings, the Tourists camera, the
// screwdriver's tip, the low five, the vehicles' seats, controls and treads,
// and the playground's cue tracks. No browser is involved, so this runs
// anywhere the packages build; CI runs its parts on separate runners.
//
// Every take, with the named checks' readings of it, and every check's probe
// is one job of the gallery bake's bounded worker queue (`runBakeWorkers`), so
// no take is planned twice: the jobs share the machine's cores, a job
// that stalls past its budget is reported by name, and the queue stops before
// the CI step's limit so the report still reaches the log.
//
// A scene's first take is also a gallery take. When the bake already played it
// from the same inputs, it judged it with these same checks and kept the
// verdict under a key of the take's composition, the sources it ran and the
// checks' sources, so that take is read from the bake instead of played again.
// Any take without such a verdict plays here.
//
// Every take of a scene marked `refusedUntil` plays too. A marked scene whose
// takes all play fails as a stale mark, and a marked take that fails for any
// cause but a package refusal fails as itself. A mark whose number is not an
// open issue of the repository fails too: a closed issue or a pull request
// tracks no limit, so it excuses no refusal.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { bakeCache } from "./bakeCache";
import { type IBakeCheck, readBakeCheck } from "./bakeResults";
import {
  type BakeWorkerMessage,
  type IBakeWorkerFailure,
  type IBakeWorkerJob,
  runBakeWorkers,
} from "./bakeWorkerPool";
import { SCENES } from "@automovie/gallery";
import type { IScene } from "@automovie/gallery";
import { checkSceneTakes, sceneChecks } from "@automovie/gallery/checks";

/** One job: a take of a played scene, a take of a marked scene or a named check. */
type ISceneJob = ISceneJob.ITake | ISceneJob.IMarked | ISceneJob.ICheck;
namespace ISceneJob {
  /** A take of a played scene. */
  export interface ITake extends IBakeWorkerJob {
    kind: "take";
    take: checkSceneTakes.ITakeJob;
  }

  /** A take of a scene marked `refusedUntil`. */
  export interface IMarked extends IBakeWorkerJob {
    kind: "marked";
    scene: string;
    index: number;
  }

  /** A named check's probe, by the check's place in `CHECKS`. */
  export interface ICheck extends IBakeWorkerJob {
    kind: "check";
    index: number;
  }
}

/*
 * A worker acknowledges each job before its synchronous run. A take or probe
 * that fails is still a completed job: its reason goes to a note in the run's
 * directory, and the worker stays for the next job, so only a worker fault
 * costs a fresh process.
 */
function child(notes: string): void {
  function send(message: BakeWorkerMessage): Promise<void> {
    return new Promise((resolve, reject): void => {
      process.send!(message, (error: Error | null): void => {
        if (error === null) resolve();
        else reject(error);
      });
    });
  }
  async function run(job: ISceneJob): Promise<void> {
    await send({ type: "stage", key: job.key, stage: "computing" });
    let failure: string | null;
    try {
      if (job.kind === "take")
        failure = sceneChecks.judge(job.take, checkSceneTakes.play(job.take));
      else if (job.kind === "marked") {
        const refused: string | null = sceneChecks.refusal(job.scene, job.index);
        if (refused !== null) fs.writeFileSync(refusal(notes, job.key), refused);
        failure = null;
      } else {
        sceneChecks.CHECKS[job.index]!.probe!();
        failure = null;
      }
    } catch (error: unknown) {
      failure = sceneChecks.reason(error);
    }
    await send({ type: "stage", key: job.key, stage: "encoding" });
    if (failure !== null) fs.writeFileSync(note(notes, job.key), failure);
    await send({ type: "complete", key: job.key });
  }
  process.on("message", (job: ISceneJob): void => {
    void run(job).catch((error: unknown): void => {
      // An IPC failure leaves the parent to observe the process closure.
      console.error(error);
      process.exitCode = 1;
      process.disconnect?.();
    });
  });
}

/* A failed job's note, by its key. */
function note(notes: string, key: string): string {
  return path.join(notes, `${key.replaceAll(" ", "-")}.txt`);
}

/* A listed scene's record. */
function record(id: string): IScene {
  return SCENES.find((scene: IScene): boolean => scene.id === id)!;
}

/* A marked take's refusal, by its job's key. */
function refusal(notes: string, key: string): string {
  return path.join(notes, `${key.replaceAll(" ", "-")}.refused.txt`);
}

/**
 * Why a `refusedUntil` mark tracks no limit, or null when it names an open
 * issue of the repository. The request carries `GITHUB_TOKEN` when CI gives
 * it, since an anonymous runner shares 60 requests an hour per address.
 *
 * @param issue The mark's issue number.
 * @returns The reason, or null for an open issue.
 */
async function untrackedMark(issue: number): Promise<string | null> {
  const token: string | undefined = process.env.GITHUB_TOKEN;
  const response: Response = await fetch(
    `https://api.github.com/repos/${repository()}/issues/${issue}`,
    {
      headers: {
        accept: "application/vnd.github+json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
    },
  );
  if (!response.ok)
    throw new Error(`GitHub answered ${response.status} for issue #${issue}`);
  const found: { state: string; pull_request?: object } =
    (await response.json()) as { state: string; pull_request?: object };
  if (found.pull_request !== undefined) return `#${issue} is a pull request`;
  return found.state === "open" ? null : `#${issue} is ${found.state}`;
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
  if (process.argv[2] === "--child") return child(process.argv[3]!);
  // `--jobs <n>` sets the worker count; one per core by default, since the
  // parent only waits on its workers.
  const at: number = process.argv.indexOf("--jobs");
  const asked: string = at === -1 ? "" : (process.argv[at + 1] ?? "");
  if (at !== -1 && /^[1-9][0-9]*$/.test(asked) === false)
    throw new Error("--jobs requires a whole number of workers");
  // `--shard <k>/<n>` plays the k-th of n parts, so CI runs the parts on
  // separate runners. A scene's takes stay in one part, so a marked scene's
  // verdict reads all its takes; scenes and probes go round-robin.
  const cut: number = process.argv.indexOf("--shard");
  const part: RegExpExecArray | null = /^([1-9][0-9]*)\/([1-9][0-9]*)$/.exec(
    cut === -1 ? "1/1" : (process.argv[cut + 1] ?? ""),
  );
  if (part === null || Number(part[1]) > Number(part[2]))
    throw new Error("--shard requires <k>/<n> with 1 <= k <= n");
  const shard: number = Number(part[1]);
  const shards: number = Number(part[2]);
  const units: Map<string, number> = new Map(
    [
      ...sceneChecks.PLAYED,
      ...sceneChecks.MARKED.map((scene: string): string => `marked ${scene}`),
      ...sceneChecks.CHECKS.map(
        (_check: sceneChecks.ICheck, index: number): string => `check ${index}`,
      ),
    ].map((unit: string, index: number): [string, number] => [unit, index]),
  );
  function mine(unit: string): boolean {
    return units.get(unit)! % shards === shard - 1;
  }
  const started: number = performance.now();
  const takes: ISceneJob.ITake[] = checkSceneTakes
    .list(sceneChecks.PLAYED)
    .map(
      (take: checkSceneTakes.ITakeJob): ISceneJob.ITake => ({
        kind: "take",
        key: `take ${take.id} ${take.index}`,
        id: `${take.id} "${take.label}"`,
        take,
      }),
    );
  // A reading of a take no job plays would pass without running.
  for (const { name, readers } of sceneChecks.CHECKS)
    for (const { scene, takes: read } of readers)
      for (const index of read)
        if (
          takes.some(
            ({ take }: ISceneJob.ITake): boolean =>
              take.id === scene && take.index === index,
          ) === false
        )
          throw new Error(`${name} reads ${scene} take ${index}, never played`);

  // The bake's verdicts, each found only under the key of this very take,
  // these sources and these checks.
  const sources: string = bakeCache.fingerprint();
  const checks: string = bakeCache.checks();
  const failed: string[] = [];
  const remaining: ISceneJob.ITake[] = [];
  let judged: number = 0;
  for (const job of takes) {
    if (!mine(job.take.id)) continue;
    const key: string = bakeCache.check(
      bakeCache.take(sources, checkSceneTakes.compose(job.take)),
      checks,
      job.take,
    );
    const verdict: IBakeCheck | null = readBakeCheck(
      bakeCache.checkPath(bakeCache.RESULTS, key),
      key,
    );
    if (verdict === null) {
      remaining.push(job);
      continue;
    }
    ++judged;
    console.log(`  judged ${job.id} by the bake`);
    if (verdict.failure !== null)
      failed.push(`FAIL ${job.id}: ${verdict.failure}`);
  }
  const scenes: string[] = sceneChecks.MARKED.filter(
    (scene: string): boolean => mine(`marked ${scene}`),
  );
  const marked: ISceneJob.IMarked[] = scenes.flatMap(
    (scene: string): ISceneJob.IMarked[] =>
      record(scene).takes.map(
        ({ label }: IScene.ITake, index: number): ISceneJob.IMarked => ({
          kind: "marked",
          key: `marked ${scene} ${index}`,
          id: `${scene} "${label}"`,
          scene,
          index,
        }),
      ),
  );
  const jobs: ISceneJob[] = [
    ...sceneChecks.CHECKS.flatMap(
      (
        { name, probe }: sceneChecks.ICheck,
        index: number,
      ): ISceneJob.ICheck[] =>
        probe === null || !mine(`check ${index}`)
          ? []
          : [{ kind: "check", key: `check ${index}`, id: name, index }],
    ),
    ...remaining,
    ...marked,
  ];
  console.log(
    `Part ${shard} of ${shards}: ${judged} takes judged by the bake, ${remaining.length} to play, ${marked.length} takes of marked scenes`,
  );
  // The marked takes that played, so a marked scene all of whose takes played
  // is a stale mark.
  const played: Set<string> = new Set();
  const notes: string = fs.mkdtempSync(path.join(os.tmpdir(), "scene-checks-"));
  const failures: IBakeWorkerFailure[] = await runBakeWorkers({
    args: [__filename, "--child", notes],
    jobs,
    parallel: at === -1 ? os.availableParallelism() : Number(asked),
    startupTimeout: 2 * 60_000,
    // The slowest job played locally, one take of Victory Lap with a low five
    // and its readings, took about 90 s; five minutes leave room for a slower
    // runner. The queue ends two
    // minutes inside the CI step's ten-minute limit, which also loads this
    // program, so the failures below still print.
    takeTimeout: 5 * 60_000,
    totalTimeout: 8 * 60_000,
    accept: (job: ISceneJob): "baked" | "refused" => {
      const file: string = note(notes, job.key);
      if (fs.existsSync(file)) {
        failed.push(`FAIL ${job.id}: ${fs.readFileSync(file, "utf8")}`);
        return "refused";
      }
      if (job.kind !== "marked") return "baked";
      if (fs.existsSync(refusal(notes, job.key))) return "refused";
      played.add(job.key);
      return "baked";
    },
    report: (line: string): void => console.log(line),
  }).finally((): void => fs.rmSync(notes, { recursive: true, force: true }));
  for (const scene of scenes)
    if (
      marked.every(
        (job: ISceneJob.IMarked): boolean =>
          job.scene !== scene || played.has(job.key),
      )
    )
      failed.push(
        `FAIL ${scene}: every take plays, so its refusedUntil #${record(scene).refusedUntil} mark is stale`,
      );
  // One request per issue, however many scenes it marks.
  const verdicts: Map<number, Promise<string | null>> = new Map();
  for (const scene of scenes) {
    const issue: number = record(scene).refusedUntil!;
    if (verdicts.has(issue) === false)
      verdicts.set(issue, untrackedMark(issue));
    const untracked: string | null = await verdicts.get(issue)!;
    if (untracked !== null)
      failed.push(
        `FAIL ${scene}: its refusedUntil mark tracks no limit, since ${untracked}`,
      );
  }
  for (const line of failed) console.error(line);
  for (const { job, type, stage, message } of failures)
    console.error(`FAIL ${job.id} (${type} at ${stage}): ${message}`);
  // Each marked scene is checked twice: as a stale mark and as a tracked one.
  const total: number = jobs.length + judged + 2 * scenes.length;
  const passed: number = total - failed.length - failures.length;
  console.log(
    `${passed} of ${total} jobs passed in ${Math.round((performance.now() - started) / 1000)} s`,
  );
  if (passed !== total) process.exitCode = 1;
  else
    console.log(
      `Part ${shard} of ${shards}: every take of its played scenes played, and its ${scenes.length} marked scenes still refuse.`,
    );
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
