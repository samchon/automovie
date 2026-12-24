import { type ChildProcess, spawn } from "node:child_process";
import { getHeapStatistics } from "node:v8";

/** One take a process computes: its result key and its id for reports. */
export interface IBakeTask {
  key: string;
  id: string;
}

/** What a process reports about the take it was assigned. */
export type BakeMessage =
  | BakeMessage.IStage
  | BakeMessage.IComplete
  | BakeMessage.IFailed;
export namespace BakeMessage {
  /** The process entered a phase of the take. */
  export interface IStage {
    type: "stage";
    key: string;
    stage: "computing" | "encoding";
    profile?: boolean;
  }

  /** The process staged the take's result. */
  export interface IComplete {
    type: "complete";
    key: string;
    /**
     * The process's V8 heap in use after the take, in bytes. A resident process
     * keeps its heap across takes, so a rising floor over its takes shows
     * memory one take leaves to the next.
     */
    heap: number;

    /** An explicit verdict from a process that judges rather than stages a take. */
    verdict?: string | null;
  }

  /** The computation threw instead of returning a take or a refusal. */
  export interface IFailed {
    type: "failed" | "timeout";
    key: string;
    message: string;
  }
}

/** A take the queue did not complete, with its last known phase. */
export interface IBakeFailure {
  job: IBakeTask;
  type: "process-failure" | "timeout";
  stage: "queued" | "starting" | "computing" | "encoding";
  elapsed: number;
  message: string;
}

/** Terminal outcomes after retries, with one dispatch count per job. */
export interface IBakeRun {
  failures: IBakeFailure[];
  summary: string;
}

interface IBakeOptions<Job extends IBakeTask> {
  args: readonly string[];
  /** Compressed parent emit sent once on each new process's standard input. */
  modules?: Buffer;
  /** Process environment; when absent, processes inherit the launcher environment. */
  env?: NodeJS.ProcessEnv;
  jobs: readonly Job[];
  startupTimeout: number;
  takeTimeout: number;
  totalTimeout: number;
  accept: (job: Job, result: BakeMessage.IComplete) => "baked" | "refused";
  report: (line: string) => void;
}

interface IRun {
  child: ChildProcess;
  closed: Promise<void>;
}

/**
 * Run takes in order under one monitor. A separate CLI process allows the
 * monitor to interrupt a blocked solve and resume after a crash. Retry once
 * only if a previously used process died before acknowledging its next take.
 */
export async function runBake<Job extends IBakeTask>(
  options: IBakeOptions<Job>,
): Promise<IBakeRun> {
  const started: number = performance.now();
  const deadline: number = started + options.totalTimeout;
  const failures: IBakeFailure[] = [];
  const free: number = Math.floor(process.availableMemory() / 1_048_576);
  const space: number | null =
    free > 0 && free * 1_048_576 < getHeapStatistics().heap_size_limit ? free : null;
  const args: readonly string[] = [
    ...(space === null ? [] : [`--max-old-space-size=${space}`]),
    ...(options.modules === undefined ? [] : [require.resolve("../../scripts/bakeEntry")]),
    ...options.args,
  ];
  if (space !== null)
    options.report(`  V8 old space is bounded at ${space} MB`);
  let next: number = 0;
  let run: IRun | null = null;
  let served: number = 0;
  try {
    while (next < options.jobs.length && performance.now() < deadline) {
      const job: Job = options.jobs[next++]!;
      for (;;) {
        run ??= start(args, options.env, options.modules);
        const failure: IBakeFailure | null = await dispatch(
          run.child,
          job,
          deadline,
          options,
        );
        if (failure === null) {
          ++served;
          break;
        }
        const retry: boolean =
          failure.stage === "starting" &&
          served !== 0 &&
          performance.now() < deadline;
        options.report(
          `${formatFailure(failure)}${retry ? "; retrying on a fresh run" : ""}`,
        );
        const failed: IRun = run;
        run = null;
        served = 0;
        await stop(failed);
        if (!retry) {
          failures.push(failure);
          break;
        }
      }
    }
  } finally {
    if (run !== null) await stop(run);
  }
  for (const job of options.jobs.slice(next)) {
    const failure: IBakeFailure = {
      job,
      type: "timeout",
      stage: "queued",
      elapsed: Math.round(performance.now() - started),
      message: "bake budget expired before dispatch",
    };
    failures.push(failure);
    options.report(formatFailure(failure));
  }
  // A retry is still one job. Queued jobs never reached a process, so they
  // report exhaustion of the queue budget without a verdict on the take.
  const expired: Record<IBakeFailure["stage"], number> = {
    queued: 0,
    starting: 0,
    computing: 0,
    encoding: 0,
  };
  let timeouts: number = 0;
  for (const failure of failures)
    if (failure.type === "timeout") {
      ++expired[failure.stage];
      ++timeouts;
    }
  const faults: number = failures.length - timeouts;
  const summary: string =
    `${next} of ${options.jobs.length} jobs dispatched, ` +
    `${faults} process failure${faults === 1 ? "" : "s"}, ` +
    `${timeouts} timeout${timeouts === 1 ? "" : "s"} ` +
    `(${expired.queued} queued, ${expired.starting} starting, ` +
    `${expired.computing} computing, ${expired.encoding} encoding)`;
  options.report(`  ${summary}`);
  return { failures, summary };
}

function start(
  args: readonly string[],
  env: NodeJS.ProcessEnv | undefined,
  modules: Buffer | undefined,
): IRun {
  const child: ChildProcess = spawn(process.execPath, args, {
    stdio: [modules === undefined ? "ignore" : "pipe", "inherit", "inherit", "ipc"],
    env,
  });
  if (modules !== undefined) {
    // Killing a process during startup can close the pipe during the write.
    // The queue records the timeout or process closure through dispatch.
    child.stdin!.on("error", () => {});
    child.stdin!.end(modules);
  }
  // An idle process can fail before its next take installs the error listener.
  child.on("error", () => {});
  const closed: Promise<void> = new Promise((resolve) =>
    child.once("close", () => resolve()),
  );
  return { child, closed };
}

async function stop(run: IRun): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  try {
    if (run.child.exitCode === null && run.child.signalCode === null)
      run.child.kill("SIGKILL");
    await Promise.race([
      run.closed,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error(
                `Gallery run ${run.child.pid ?? "unknown"} did not close`,
              ),
            ),
          5_000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
    // A failed termination is an infrastructure error. Release the parent's
    // handles so its report can reach the build runner.
    if (run.child.connected) run.child.disconnect();
    run.child.unref();
  }
}

function dispatch<Job extends IBakeTask>(
  child: ChildProcess,
  job: Job,
  queueDeadline: number,
  options: IBakeOptions<Job>,
): Promise<IBakeFailure | null> {
  return new Promise((resolve) => {
    const started: number = performance.now();
    let stage: IBakeFailure["stage"] = "starting";
    let finished: boolean = false;
    let deadline: number = Math.min(
      queueDeadline,
      started + options.startupTimeout,
    );
    function elapsed(): number {
      return Math.round(performance.now() - started);
    }
    function settle(failure: IBakeFailure | null): void {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      child.off("message", onMessage);
      child.off("error", onError);
      child.off("close", onClose);
      resolve(failure);
    }
    function fail(type: IBakeFailure["type"], message: string): void {
      return settle({ job, type, message, stage, elapsed: elapsed() });
    }
    function expired(): void {
      return fail(
        "timeout",
        deadline === queueDeadline
          ? "bake budget expired"
          : stage === "starting"
            ? "process startup budget expired"
            : "take budget expired",
      );
    }
    function onError(error: unknown): void {
      if (performance.now() >= deadline) return expired();
      return fail(
        "process-failure",
        error instanceof Error ? error.message : String(error),
      );
    }
    function onClose(code: number | null, signal: NodeJS.Signals | null): void {
      if (performance.now() >= deadline) return expired();
      return fail("process-failure", `process exited with ${signal ?? code}`);
    }
    function onMessage(message: BakeMessage): void {
      const received: number = performance.now();
      if (received >= deadline) return expired();
      if (message.key !== job.key)
        return fail("process-failure", "unexpected result identity");
      if (
        message.type === "stage" &&
        ((stage === "starting" && message.stage === "computing") ||
          (stage === "computing" && message.stage === "encoding"))
      ) {
        stage = message.stage;
        if (stage === "computing") {
          // Loading the compiler and motion modules has its own bound. The
          // take clock starts when the child can actually enter the solve.
          clearTimeout(timer);
          deadline = Math.min(queueDeadline, received + options.takeTimeout);
          // The child interrupts JS at the deadline. Give it time to print
          // CPU samples, but never accept a result past the original budget.
          const flush = message.profile ? Math.min(5000, queueDeadline - deadline) : 0;
          timer = setTimeout(expired, Math.min(2147483647, deadline - received + flush));
        }
        options.report(`  ${stage} ${job.id} (${elapsed()} ms)`);
      } else if (message.type === "timeout") {
        expired();
      } else if (message.type === "failed") {
        fail("process-failure", message.message);
      } else if (message.type === "complete" && stage === "encoding") {
        try {
          options.report(
            `  ${options.accept(job, message)} ${job.id} (${elapsed()} ms, heap ${Math.round(message.heap / 1_048_576)} MB)`,
          );
          settle(null);
        } catch (error) {
          onError(error);
        }
      } else {
        fail("process-failure", "unexpected process message");
      }
    }
    let timer: NodeJS.Timeout = setTimeout(expired, deadline - started);
    options.report(`  assigned ${job.id} to process ${child.pid ?? "starting"}`);
    child.on("message", onMessage);
    child.once("error", onError);
    child.once("close", onClose);
    if (deadline <= started) return expired();
    if (!child.connected) return onClose(child.exitCode, child.signalCode);
    try {
      child.send(job, (error) => {
        if (error !== null) onError(error);
      });
    } catch (error) {
      onError(error);
    }
  });
}

function formatFailure(failure: IBakeFailure): string {
  return `  ${failure.type} ${failure.job.id} at ${failure.stage} (${failure.elapsed} ms): ${failure.message}`;
}
