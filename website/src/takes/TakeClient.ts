import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import type { IPlaygroundRefusal } from "../playground/structures/IPlaygroundRefusal";
import type { IPlaygroundVerdicts } from "../playground/structures/IPlaygroundVerdicts";
import type { ITake } from "./structures/ITake";
import type { ITakeRequest } from "./structures/ITakeRequest";
import type { ITakeResponse } from "./structures/ITakeResponse";

/**
 * The page's side of the take workers: the one path by which a scene view and
 * the playground compute a composition.
 *
 * Requests wait in one queue and run on workers made on demand. Callers share
 * pending work and reuse recent completed takes and refusals. A queued take
 * leaves the queue when its last waiter leaves, so scrolling past a gallery
 * does not hold the views the visitor stops at.
 */
export namespace TakeClient {
  /** What computing a composition gives. */
  export type Result =
    | {
        /** The composition plans. */
        kind: "take";

        /** Its take. */
        take: ITake;
      }
    | {
        /** The packages refused it. */
        kind: "refusal";

        /** Why, in their words. */
        refusal: IPlaygroundRefusal;
      };

  /** One request in the queue or on a worker. */
  interface IJob {
    /** What is asked. */
    request: ITakeRequest;

    /**
     * The worker that must answer it, as one that built the performance a
     * verdict reads; any when null.
     */
    owner: IWorker | null;

    /** Views still waiting for it; a queued take nobody waits for is dropped. */
    waiting: number;

    /** Settle it with the worker's answer. */
    answer(response: ITakeResponse): void;

    /** Settle it with a failure of the worker itself. */
    fail(error: Error): void;
  }

  /** One worker of the pool. */
  interface IWorker {
    /** The worker. */
    worker: Worker;

    /** The request it is answering; null while idle. */
    job: IJob | null;
  }

  /** A shared take request in the queue or on a worker. */
  interface IPending {
    job: IJob;
    result: Promise<Result>;
  }

  /** A recent answer and the size of its owned packed buffer. */
  interface ICompleted {
    result: Result;
    bytes: number;
  }

  /** Packed backing storage the page's cache may retain. */
  const MAX_RETAINED_BYTES: number = 32 * 1024 * 1024;

  /** Bound keys and metadata even when answers contain few or no packed bytes. */
  const MAX_RETAINED_ENTRIES: number = 64;

  const queue: IJob[] = [];
  const pool: IWorker[] = [];
  const pending: Map<string, IPending> = new Map();
  const completed: Map<string, ICompleted> = new Map();
  let retainedBytes: number = 0;

  /**
   * The latest successful composition on each worker, in completion order.
   * A worker keeps only its last performance for a subsequent verdict.
   */
  const builders: Map<IWorker, string> = new Map();
  let next: number = 0;

  /**
   * Compute a composition's take, or read it from this page's cache.
   *
   * @param composition The composition.
   * @param fps Frames a second of its track.
   * @param signal Aborted when the caller stops waiting. A take a worker
   *   already started still runs and can be reused.
   * @returns The take or the packages' refusal.
   * @throws {DOMException} An `AbortError` when `signal` aborts first.
   * @throws {Error} When the worker fails outside the packages' refusals.
   */
  export function take(
    composition: IPlaygroundComposition,
    fps: number,
    signal?: AbortSignal,
  ): Promise<Result> {
    if (signal?.aborted === true) return Promise.reject(aborted());
    const key: string = JSON.stringify([fps, composition]);
    const cached: ICompleted | undefined = completed.get(key);
    if (cached !== undefined) {
      completed.delete(key);
      completed.set(key, cached);
      return follow(key, Promise.resolve(cached.result), signal);
    }

    let entry: IPending | undefined = pending.get(key);
    if (entry === undefined) {
      const { job, response }: { job: IJob; response: Promise<ITakeResponse> } =
        enqueue({ kind: "take", id: next++, composition, fps }, null);
      const made: IPending = {
        job,
        result: response
          .then((answer: ITakeResponse): Result => {
            if (answer.kind === "take")
              return retain(key, { kind: "take", take: answer.take });
            if (answer.kind === "refusal")
              return retain(key, { kind: "refusal", refusal: answer.refusal });
            throw new Error(
              answer.kind === "error"
                ? answer.message
                : `The take worker answered a take with ${answer.kind}`,
            );
          })
          .finally((): void => {
            if (pending.get(key) === made) pending.delete(key);
          }),
      };
      pending.set(key, made);
      entry = made;
    }
    return follow(key, entry.result, signal, entry.job);
  }

  /** Keep a result while its backing storage and cache entry fit the budgets. */
  function retain(key: string, result: Result): Result {
    const bytes: number =
      result.kind === "take" ? result.take.track.values.buffer.byteLength : 0;
    if (bytes > MAX_RETAINED_BYTES) return result;
    while (
      completed.size >= MAX_RETAINED_ENTRIES ||
      retainedBytes + bytes > MAX_RETAINED_BYTES
    ) {
      const oldest: string = completed.keys().next().value!;
      retainedBytes -= completed.get(oldest)!.bytes;
      completed.delete(oldest);
    }
    completed.set(key, { result, bytes });
    retainedBytes += bytes;
    return result;
  }

  /**
   * Read every physical bound on a composition's performance, on the worker
   * that built it when that worker is still there.
   *
   * @param composition The composition.
   * @returns The report.
   * @throws {Error} When the packages refuse the composition or the worker
   *   fails.
   */
  export async function verdicts(
    composition: IPlaygroundComposition,
  ): Promise<IPlaygroundVerdicts> {
    const key: string = JSON.stringify(composition);
    let builder: IWorker | null = null;
    for (const [worker, recent] of builders)
      if (recent === key) builder = worker;
    const answer: ITakeResponse = await enqueue(
      { kind: "verdicts", id: next++, composition },
      builder,
    ).response;
    if (answer.kind === "verdicts") return answer.verdicts;
    throw new Error(
      answer.kind === "error"
        ? answer.message
        : answer.kind === "refusal"
          ? answer.refusal.message
          : `The take worker answered verdicts with ${answer.kind}`,
    );
  }

  /** One caller's wait on a shared take, which it may abandon. */
  function follow(
    key: string,
    answer: Promise<Result>,
    signal: AbortSignal | undefined,
    job?: IJob,
  ): Promise<Result> {
    // A caller without a signal waits to the end, so it keeps the take queued.
    if (job !== undefined) job.waiting++;
    if (signal === undefined) return answer;
    return new Promise(
      (resolve: (result: Result) => void, reject: (error: unknown) => void) => {
        function finish(): void {
          signal!.removeEventListener("abort", abandon);
          if (job !== undefined) job.waiting--;
        }
        function abandon(): void {
          const error: DOMException = aborted();
          finish();
          reject(error);
          if (job === undefined || job.waiting !== 0) return;

          const at: number = queue.indexOf(job);
          if (at !== -1) {
            queue.splice(at, 1);
            pending.delete(key);
            job.fail(error);
          }
        }
        answer.then(
          (result: Result): void => {
            if (signal.aborted) return;
            finish();
            resolve(result);
          },
          (error: unknown): void => {
            if (signal.aborted) return;
            finish();
            reject(error);
          },
        );
        if (signal.aborted) abandon();
        else signal.addEventListener("abort", abandon, { once: true });
      },
    );
  }

  /** The caller stopped waiting before its result arrived. */
  function aborted(): DOMException {
    return new DOMException("The view stopped waiting", "AbortError");
  }

  /** Queue a request and start whatever the pool can take. */
  function enqueue(
    request: ITakeRequest,
    owner: IWorker | null,
  ): { job: IJob; response: Promise<ITakeResponse> } {
    let job!: IJob;
    const response: Promise<ITakeResponse> = new Promise(
      (
        resolve: (response: ITakeResponse) => void,
        reject: (error: Error) => void,
      ): void => {
        job = { request, owner, waiting: 0, answer: resolve, fail: reject };
      },
    );
    queue.push(job);
    dispatch();
    return { job, response };
  }

  /** Hand every queued request a worker can take to one, in the queue's order. */
  function dispatch(): void {
    for (const job of [...queue]) {
      let worker: IWorker | undefined;
      if (job.owner !== null && pool.includes(job.owner)) {
        // A verdict waits for the worker that keeps its performance.
        if (job.owner.job !== null) continue;
        worker = job.owner;
      } else
        worker =
          pool.find((w: IWorker): boolean => w.job === null) ??
          (pool.length < limit() ? spawn() : undefined);
      if (worker === undefined) return;
      queue.splice(queue.indexOf(job), 1);
      worker.job = job;
      worker.worker.postMessage(job.request);
    }
  }

  /**
   * The most workers at once: one per logical core but one, which the page's
   * main thread keeps for drawing and input.
   */
  function limit(): number {
    return Math.max(1, (navigator.hardwareConcurrency || 1) - 1);
  }

  /** Start one worker; it imports the packages before its first answer. */
  function spawn(): IWorker {
    const made: IWorker = {
      worker: new Worker(new URL("./package/TakeWorker.ts", import.meta.url)),
      job: null,
    };
    made.worker.onmessage = (event: MessageEvent<ITakeResponse>): void => {
      const job: IJob | null = made.job;
      made.job = null;
      if (job !== null) {
        if (event.data.kind === job.request.kind) {
          builders.delete(made);
          builders.set(made, JSON.stringify(job.request.composition));
        }
        job.answer(event.data);
      }
      dispatch();
    };

    // A worker that throws outside an answer, as when its code fails to
    // load, is replaced: its request fails and the queue goes on.
    made.worker.onerror = (event: ErrorEvent): void => {
      event.preventDefault();
      pool.splice(pool.indexOf(made), 1);
      builders.delete(made);
      made.worker.terminate();
      made.job?.fail(
        new Error(event.message || "The take worker stopped with an error"),
      );
      made.job = null;
      dispatch();
    };
    pool.push(made);
    return made;
  }
}
