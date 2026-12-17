import { build, type BuildOptions, type BuildResult, type Plugin, type PluginBuild, type ResolveResult } from "esbuild";
import assert from "node:assert/strict";
import { basename, dirname } from "node:path";
import { spawn, type ChildProcess } from "node:child_process";

import type {
  IProfileCase,
  IProfileCheckpoint,
  IProfileResult,
  IProfileRow,
  IProfileStage,
  IProfileTimed,
  IProfileWorkCheckpoint,
  ProfileMode,
} from "./profileTypes.mjs";

type Progress = IProfileStage | IProfileCheckpoint | IProfileWorkCheckpoint | IProfileTimed;

/** A deadline applies to one running take. Queued takes have no clock. */
function receive<T extends object>(
  child: ChildProcess,
  deadlineMs: number,
  index?: number,
  progress?: (event: Progress) => void,
): Promise<T> {
  return new Promise<T>((resolve, reject): void => {
    const deadline: number = performance.now() + deadlineMs;
    function expire(): void {
      clear();
      reject(new Error("Motion profile deadline exceeded", { cause: "timeout" }));
    }
    function clear(): void {
      clearTimeout(timer);
      child.off("message", message);
      child.off("error", failure);
      child.off("close", exit);
    }
    function message(value: T | Progress): void {
      if (performance.now() >= deadline) return expire();
      if ("stage" in value || "placement" in value || "workCheckpoint" in value || "timed" in value) {
        progress?.(value);
        return;
      }
      clear();
      resolve(value);
    }
    function failure(error: Error): void {
      if (performance.now() >= deadline) return expire();
      clear();
      reject(error);
    }
    function exit(code: number | null, signal: NodeJS.Signals | null): void {
      failure(new Error("Motion profile exited with " + (signal ?? code)));
    }
    const timer: NodeJS.Timeout = setTimeout(expire, deadlineMs);
    child.on("message", message);
    child.once("error", failure);
    child.once("close", exit);
    if (index === undefined) return;
    // An idle process can close before its next case is sent. Settle the
    // same promise on a failed send so no deadline or listener is orphaned.
    if (!child.connected) return exit(child.exitCode, child.signalCode);
    try {
      child.send(index, (error) => {
        if (error) failure(error);
      });
    } catch (error) {
      failure(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

/** Match each imported operation to its owner before attributing work to it. */
const owners: readonly string[] = [
  "action-placement/preparePlaceHumanIntent",
  "action-placement/readAuthoredHumanMotion",
  "action-placement/sameHumanEntryRates",
  "arm-pose-planning/prepareFitHumanLimb",
  "prepared-tracks/prepare-fit-human-limb-key/prepareKeyProjection",
  "arm-pose-planning/prepareProjectHumanLimb",
  "limb-chain-placement/prepareSolveHumanLimbFit",
  "grasp/prepareHumanGripChoice",
  "prepared-tracks/prepare-custody-push/refinePushGrip",
  "prepared-tracks/prepareHumanLimbTrackResult",
  "object-articulation/verifyHumanDrivenGripKeys",
  "action-placement/prepareAgain",
  "action-preparation/prepareFixedHumanPlan",
  "support-contacts/prepareSupportInterval",
  "performance-playback/prepareHumanPlaybackPose",
  "prepared-tracks/prepareCustodyShareResult",
  "prepared-tracks/prepare-custody-share/bindHand",
  "prepared-tracks/prepare-custody-share/prepareHand",
  "prepared-tracks/prepareCustodyPush",
  "action-placement/readHumanPerformanceWhere",
  "action-placement/preparePaceHumanMotion",
  "floor-cleaning/prepareCleaningStroke",
  "prepared-tracks/prepare-custody-share/prepareShareRecourse",
  "prepared-tracks/prepare-custody-share/prepareSharedShaft",
  "prepared-tracks/prepare-custody-share/prepareShareReach",
  "prepared-tracks/prepare-custody-share/prepareShareLean",
  "trunk-crouch/prepareHumanTrunkCrouchCandidate",
  "motion-compiler/composition/compileHumanComposition",
  "motion-compiler/lowerMotionProgram",
  "arm-trajectory/solver/planHumanArmTrajectory",
  "arm-trajectory/solver/prepareHumanArmTrajectoryEvaluate",
  "arm-trajectory/solver/repairHumanArmTrajectory",
  "arm-clearance/prepareHumanArmObstacles",
  "body-kinematics/preparePoseBones",
  "arm-trajectory/clearance/prepareHumanArmTrajectoryMaterialSweep",
  "arm-trajectory/human-arm-trajectory-overlap/prepareCrossing",
  "arm-trajectory/human-arm-trajectory-overlap/prepareEmbedded",
  "arm-trajectory/human-arm-trajectory-sweep/prepareLinks",
];

const operations: string[] = owners.map((owner: string): string => basename(owner));

/** An unrelated file with the same leaf name cannot satisfy a missing boundary. */
export function profileBoundary(path: string): boolean {
  const source: string = path.replaceAll("\\", "/");
  const prefix: string = "/packages/motions/src/internal/";
  const offset: number = source.lastIndexOf(prefix);
  if (offset < 0 || !source.endsWith(".ts")) return false;
  const owner: string = source.slice(offset + prefix.length, -3);
  return owner === "performance-playback/prepareHumanPlaybackState" || owners.includes(owner);
}

/** Wrap only named imports in the diagnostic child. The original modules stay intact. */
function attribution(mode: ProfileMode): Plugin {
  const playback: string = "prepareHumanPlaybackState";
  const targets: string[] = mode === "work" ? operations
      : mode === "explain" ? [playback, "preparePlaceHumanIntent", "prepareAgain"] : [...operations, playback];
  const filter: RegExp = new RegExp("/(" + targets.join("|") + ")(\\.[cm]?[jt]s)?$");
  return {
    name: "motion-work",
    setup(builder: PluginBuild): void {
      const missing: Set<string> = new Set(targets);
      builder.onResolve({ filter, namespace: "file" }, async (args) => {
        if (args.pluginData === missing) return;
        const resolved: ResolveResult = await builder.resolve(args.path, {
          resolveDir: args.resolveDir, kind: args.kind, pluginData: missing,
        });
        if (!profileBoundary(resolved.path)) return;
        return { path: resolved.path, namespace: "motion-work" };
      });
      builder.onLoad({ filter: /.*/, namespace: "motion-work" }, ({ path }) => {
        const name: string = basename(path, ".ts");
        missing.delete(name);
        const source: string = JSON.stringify(path);
        return {
          resolveDir: dirname(path),
          contents: [
            "import { " + name + " as original } from " + source + ";",
            "export * from " + source + ";",
            "export function " + name + "(...args) {",
            name === playback
              ? "  return PROFILE_WORK.playback(original, this, args);"
              : mode === "explain"
                ? "  return PROFILE_WORK.diagnose(" + JSON.stringify(name) + ", original, this, args);"
                : "  return PROFILE_WORK.invoke(" + JSON.stringify(name) + ", original, this, args);",
            "}",
          ].join("\n"),
        };
      });
      builder.onEnd(({ errors }) => {
        if (!errors.length && missing.size)
          throw new Error("Missing motion work boundaries: " + [...missing].join(", "));
      });
    },
  };
}

/** Bundle the selected profile into a CommonJS program. */
export async function bundleProfile(
  entry: Pick<BuildOptions, "entryPoints" | "stdin">,
  work?: string,
  mode: ProfileMode = "work",
): Promise<string> {
  const result: BuildResult = await build({
    ...entry,
    ...(work ? {
      inject: [work],
      define: { PROFILE_MODE: JSON.stringify(mode) },
      plugins: [attribution(mode)],
    } : { define: { PROFILE_WORK: "undefined" } }),
    bundle: true,
    write: false,
    format: "cjs",
    platform: "node",
    target: "node22",
  });
  return result.outputFiles![0]!.text;
}

/** Selection of a profile run. */
export interface IProfileRunOptions {
  list?: boolean;
  case?: string[];
  shard: number;
  shards: number;
  timeoutMs: number;
}

/** Preserve the last observations before termination and restart. */
export function interruptedProfile(
  error: unknown,
  started: number,
  stoppedMs: number,
  marker: IProfileStage | undefined,
  checkpoint: IProfileCheckpoint | undefined,
  work?: IProfileWorkCheckpoint,
): IProfileResult {
  return {
    status: error instanceof Error && error.cause === "timeout" ? "timeout" : "error",
    elapsedMs: stoppedMs - started,
    timing: null,
    reason: String(error),
    ...(work && {
      ...(work.mode !== "explain" && { work: work.workCheckpoint }),
      ...(work.explanation && { explanation: work.explanation }),
      partialWork: true,
      ...(work.noticed && { firstFinding: work.noticed }),
    }),
    ...(marker && { stoppedIn: marker.stage, stageElapsedMs: stoppedMs - marker.enteredMs }),
    ...(checkpoint && {
      placements: checkpoint.completed,
      lastObserved: {
        placement: checkpoint.placement, ageMs: stoppedMs - checkpoint.observedMs,
        ...(checkpoint.phase && { phase: checkpoint.phase }),
        ...(checkpoint.finished && { finished: true }),
      },
    }),
  };
}

/**
 * Keep a completed timing when the deadline or an exit stops its check. The
 * unfinished check is a failure, never an unread or passed take.
 */
export function interruptedCheck(error: unknown, { timed, fps, readers }: IProfileTimed): IProfileResult {
  const timeout: boolean = error instanceof Error && error.cause === "timeout";
  return {
    ...timed,
    check: {
      fps, readers,
      verdict: timeout ? "timeout" : "failed",
      failure: String(error),
      compared: 0, mismatches: 0, reprepared: 0, elapsedMs: 0,
    },
  };
}

/** Print one JSON line per selected case, even when a previous take blocked. */
export async function runProfile(source: string, values: IProfileRunOptions, print: (line: string) => void): Promise<void> {
  const { shard, shards, timeoutMs: timeout } = values;
  // One process executes all cases in order. The CLI owns the deadline so
  // even a synchronous solve that never returns can be stopped.
  let child: ChildProcess | undefined;
  let closed: Promise<void>;
  function start(): Promise<IProfileCase[]> {
    const program = spawn(process.execPath, ["--input-type=commonjs", "-"], {
      stdio: ["pipe", "inherit", "inherit", "ipc"],
      serialization: "advanced",
    });
    child = program;
    closed = new Promise<void>((resolve) => program.once("close", () => resolve()));
    const ready = receive<IProfileCase[]>(program, 120000);
    program.stdin!.on("error", () => program.kill("SIGKILL"));
    program.stdin!.end(source);
    return ready;
  }
  async function stop(): Promise<void> {
    if (!child) return;
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    await closed;
    child = undefined;
  }
  // process.hrtime uses the same monotonic origin across CLI processes.
  function now(): number {
    return Number(process.hrtime.bigint()) / 1e6;
  }
  try {
    const inventory: IProfileCase[] = await start();
    const ids: Set<string> = new Set(inventory.map((item: IProfileCase): string => item.id));
    assert(ids.size > 0 && ids.size === inventory.length, "Empty or duplicate motion inventory");
    for (const id of values.case ?? []) assert(ids.has(id), "Unknown case " + id);
    if (values.list) {
      print(JSON.stringify(inventory));
      return;
    }
    for (const [index, item] of inventory.entries()) {
      if (index % shards !== shard || (values.case && !values.case.includes(item.id))) continue;
      let outcome: IProfileResult;
      if (item.missing) {
        outcome = { status: "missing", timing: null, elapsedMs: 0, reason: item.missing };
      } else {
        if (!child) assert.deepEqual(await start(), inventory, "Motion inventory changed after restart");
        const started: number = now();
        let marker: IProfileStage | undefined;
        let checkpoint: IProfileCheckpoint | undefined;
        let work: IProfileWorkCheckpoint | undefined;
        let timed: IProfileTimed | undefined;
        function progress(event: Progress): void {
          if ("workCheckpoint" in event) work = event;
          else if ("placement" in event) checkpoint = event;
          else if ("timed" in event) timed = event;
          else marker = event;
        }
        try {
          outcome = await receive<IProfileResult>(child!, timeout, index, progress);
          if (marker && !outcome.timing) {
            outcome.stoppedIn = marker.stage;
            outcome.stageElapsedMs = now() - marker.enteredMs;
          }
        } catch (error: unknown) {
          outcome = timed === undefined
            ? interruptedProfile(error, started, now(), marker, checkpoint, work)
            : interruptedCheck(error, timed);
          await stop();
        }
      }
      if (outcome.work) {
        outcome.workCoverage = "wrapped-imports-only";
        const observed: Set<string> = new Set(outcome.work.map((item) => item.operation));
        outcome.unobserved = operations.filter((name) => !observed.has(name));
      }
      const row: IProfileRow = {
        index,
        total: inventory.length,
        revision: process.env.GITHUB_SHA ?? "local",
        ...item,
        ...outcome,
      };
      print(JSON.stringify(row));
    }
  } finally {
    await stop();
  }
}
