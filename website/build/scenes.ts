// Check the planned scenes the everyday, work and passenger takes publish.
//
// Plays every take of those scenes in Node the way the take worker does, then
// reads their displayed contacts, props and refusals: the office switch and
// lamp, Fall and Rise's recovery and hip hold, Farewell's kisses and hand
// meetings, the Tourists camera, the screwdriver's tip, the low five, the
// vehicles' seats, controls and treads, and the playground's cue tracks. No
// browser is involved, so this runs anywhere the packages build; CI runs it
// after the smoke test.
//
// Every take, with the named checks' readings of it, and every check's probe
// is one job of the gallery bake's bounded worker queue (`runBakeWorkers`), so
// no take is planned twice: the jobs share the machine's cores, a job
// that stalls past its budget is reported by name, and the queue stops before
// the CI step's limit so the report still reaches the log.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { SCENES_ASSISTANCE } from "../src/scenes/data/SCENES_ASSISTANCE";
import { SCENES_HOUSEHOLD } from "../src/scenes/data/SCENES_HOUSEHOLD";
import { SCENES_VEHICLES } from "../src/scenes/data/SCENES_VEHICLES";
import { SCENES_WARDROBE } from "../src/scenes/data/SCENES_WARDROBE";
import type { IScene } from "../src/scenes/structures/IScene";
import {
  type BakeWorkerMessage,
  type IBakeWorkerFailure,
  type IBakeWorkerJob,
  runBakeWorkers,
} from "./bakeWorkerPool";
import { checkDrivingScrew } from "./checkDrivingScrew";
import { checkEverydayScenes } from "./checkEverydayScenes";
import { checkFarewellScene } from "./checkFarewellScene";
import { checkPlaygroundCues } from "./checkPlaygroundCues";
import { checkPlaygroundScheduleCuts } from "./checkPlaygroundScheduleCuts";
import { checkSceneTakes } from "./checkSceneTakes";
import { checkTourists } from "./checkTourists";
import { checkVehicleScenes } from "./checkVehicleScenes";
import { checkVictoryLap } from "./checkVictoryLap";

/**
 * The scenes whose every take must play: the families these takes added and the
 * scenes they repaired or restored.
 */
const PLAYED: readonly string[] = [
  ...[
    ...SCENES_ASSISTANCE,
    ...SCENES_WARDROBE,
    ...SCENES_HOUSEHOLD,
    ...SCENES_VEHICLES,
  ].map((scene: IScene): string => scene.id),
  "office",
  "fall-and-rise",
  "farewell",
  "tourists",
  "charades",
  "driving-a-screw",
  "walk-and-talk",
  "snap-and-flinch",
  "schoolyard-games",
  "toasts",
  "victory-lap",
  "victory-lap-low-five",
];

/**
 * One named check that throws on failure. It reads played takes in their own
 * jobs, so a take is planned once for the bake's track and every check that
 * reads it, and it plays the variants no take publishes in a job of its own.
 */
interface ISceneCheck {
  /** What it checks, for the report. */
  name: string;

  /** The played takes it reads. */
  readers: readonly checkSceneTakes.IReader[];

  /** Plays and checks what no published take plays, if anything. */
  probe: (() => void) | null;
}

/** Each named check; all run, so one failure does not hide another. */
const CHECKS: readonly ISceneCheck[] = [
  {
    name: "office and Fall and Rise",
    readers: checkEverydayScenes.READERS,
    probe: checkEverydayScenes.probe,
  },
  {
    name: "Farewell",
    readers: checkFarewellScene.READERS,
    probe: checkFarewellScene.probe,
  },
  { name: "Tourists", readers: checkTourists.READERS, probe: null },
  { name: "Driving a Screw", readers: checkDrivingScrew.READERS, probe: null },
  {
    name: "Victory lap with a low five",
    readers: checkVictoryLap.READERS,
    probe: checkVictoryLap.probe,
  },
  {
    name: "vehicles",
    readers: checkVehicleScenes.READERS,
    probe: checkVehicleScenes.probe,
  },
  { name: "playground cue tracks", readers: [], probe: checkPlaygroundCues },
  {
    name: "playground schedule cuts",
    readers: [],
    probe: checkPlaygroundScheduleCuts,
  },
];

/** One job: a take of a played scene or a named check. */
type ISceneJob = ISceneJob.ITake | ISceneJob.ICheck;
namespace ISceneJob {
  /** A take of a played scene. */
  export interface ITake extends IBakeWorkerJob {
    kind: "take";
    take: checkSceneTakes.ITakeJob;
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
    let failure: string | undefined;
    try {
      if (job.kind === "take") failure = take(job.take);
      else CHECKS[job.index]!.probe!();
    } catch (error: unknown) {
      failure = reason(error);
    }
    await send({ type: "stage", key: job.key, stage: "encoding" });
    if (failure !== undefined) fs.writeFileSync(note(notes, job.key), failure);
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

/*
 * Play one take, then run every check's reading of it. Each reading runs even
 * when another fails, so the note names every check the take breaks.
 */
function take(job: checkSceneTakes.ITakeJob): string | undefined {
  const result: checkSceneTakes.IResult = checkSceneTakes.play(job);
  if (result.success === false) return result.reason;
  const failures: string[] = [];
  for (const { name, readers } of CHECKS)
    for (const reader of readers)
      if (reader.scene === job.id && reader.takes.includes(job.index))
        try {
          reader.read(result.played);
        } catch (error: unknown) {
          failures.push(`${name}: ${reason(error)}`);
        }
  return failures.length === 0 ? undefined : failures.join("\n");
}

/* A thrown value's message. */
function reason(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/* A failed job's note, by its key. */
function note(notes: string, key: string): string {
  return path.join(notes, `${key.replaceAll(" ", "-")}.txt`);
}

async function main(): Promise<void> {
  if (process.argv[2] === "--child") return child(process.argv[3]!);
  // `--jobs <n>` sets the worker count; one per core by default, since the
  // parent only waits on its workers.
  const at: number = process.argv.indexOf("--jobs");
  const asked: string = at === -1 ? "" : (process.argv[at + 1] ?? "");
  if (at !== -1 && /^[1-9][0-9]*$/.test(asked) === false)
    throw new Error("--jobs requires a whole number of workers");
  const takes: ISceneJob.ITake[] = checkSceneTakes.list(PLAYED).map(
    (take: checkSceneTakes.ITakeJob): ISceneJob.ITake => ({
      kind: "take",
      key: `take ${take.id} ${take.index}`,
      id: `${take.id} "${take.label}"`,
      take,
    }),
  );
  // A reading of a take no job plays would pass without running.
  for (const { name, readers } of CHECKS)
    for (const { scene, takes: read } of readers)
      for (const index of read)
        if (
          takes.some(
            ({ take }: ISceneJob.ITake): boolean =>
              take.id === scene && take.index === index,
          ) === false
        )
          throw new Error(`${name} reads ${scene} take ${index}, never played`);
  const jobs: ISceneJob[] = [
    ...CHECKS.flatMap(
      ({ name, probe }: ISceneCheck, index: number): ISceneJob.ICheck[] =>
        probe === null
          ? []
          : [{ kind: "check", key: `check ${index}`, id: name, index }],
    ),
    ...takes,
  ];
  const started: number = performance.now();
  const notes: string = fs.mkdtempSync(path.join(os.tmpdir(), "scene-checks-"));
  const failed: string[] = [];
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
    accept: ({ key, id }: ISceneJob): "baked" | "refused" => {
      const file: string = note(notes, key);
      if (!fs.existsSync(file)) return "baked";
      failed.push(`FAIL ${id}: ${fs.readFileSync(file, "utf8")}`);
      return "refused";
    },
    report: (line: string): void => console.log(line),
  }).finally((): void => fs.rmSync(notes, { recursive: true, force: true }));
  for (const line of failed) console.error(line);
  for (const { job, type, stage, message } of failures)
    console.error(`FAIL ${job.id} (${type} at ${stage}): ${message}`);
  const passed: number = jobs.length - failed.length - failures.length;
  console.log(
    `${passed} of ${jobs.length} jobs passed in ${Math.round((performance.now() - started) / 1000)} s`,
  );
  if (passed !== jobs.length) process.exitCode = 1;
  else
    console.log(
      `${PLAYED.length} scenes play every take; their contacts hold.`,
    );
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
