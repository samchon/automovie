import type { IPlaygroundComposition } from "../../../playground/structures/IPlaygroundComposition";
import type { IPlaygroundVerdicts } from "../../../playground/structures/IPlaygroundVerdicts";
import type { ITakeRequest } from "../../structures/ITakeRequest";
import type { ITakeResponse } from "../../structures/ITakeResponse";
import type { ITakeResult } from "../../structures/ITakeResult";
import type { ICostCache } from "../cost-cache/ICostCache";
import { readCostCache } from "../cost-cache/readCostCache";
import { writeCostCache } from "../cost-cache/writeCostCache";
import type { ITakeClient } from "./ITakeClient";
import type { ITakeHost } from "./ITakeHost";
import type { ITakeJob } from "./ITakeJob";
import type { ITakePending } from "./ITakePending";
import type { ITakeSlot } from "./ITakeSlot";

/**
 * A take client over a host's workers and a cache of recent results.
 *
 * Requests wait in one queue and run on workers started on demand. Each caller
 * names its composition by a key its owner computed once, as Gaffer's
 * `LRUCache::get` takes the hash its node computed (GafferHQ/gaffer
 * include/Gaffer/Private/IECorePreview/LRUCache.inl), so the client never
 * serializes a composition. Callers of one key share its pending request; a
 * queued request leaves the queue when its last waiter leaves. A settled take
 * or refusal enters `recent`, whose cost is the bytes of the take's packed
 * backing buffer, so the page retains a bounded number of bytes and entries.
 * A failed request is never retained, so a later call retries it. Evicting a
 * result only stops the cache holding it: a view that holds the take keeps it.
 *
 * @param host Where the workers start.
 * @param recent The cache of settled results.
 * @returns The client.
 */
export function createTakeClient(
  host: ITakeHost,
  recent: ICostCache<ITakeResult>,
): ITakeClient {
  const queue: ITakeJob[] = [];
  const pool: ITakeSlot[] = [];
  const pending: Map<string, ITakePending> = new Map();

  // The latest successful composition on each worker, in completion order.
  // A worker keeps only its last performance for a subsequent verdict.
  const builders: Map<ITakeSlot, string> = new Map();
  let next: number = 0;

  function take(
    key: string,
    composition: IPlaygroundComposition,
    fps: number,
    signal?: AbortSignal,
  ): Promise<ITakeResult> {
    if (signal?.aborted === true) return Promise.reject(aborted());
    const cached: ITakeResult | undefined = readCostCache(recent, key);
    if (cached !== undefined)
      return follow(key, Promise.resolve(cached), signal);

    let entry: ITakePending | undefined = pending.get(key);
    if (entry === undefined) {
      const { job, response }: { job: ITakeJob; response: Promise<ITakeResponse> } =
        enqueue({ kind: "take", id: next++, composition, fps }, null, key);
      const made: ITakePending = {
        job,
        result: response
          .then((answer: ITakeResponse): ITakeResult => {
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

  /** Enter a settled result into the recent results, at its buffer's bytes. */
  function retain(key: string, result: ITakeResult): ITakeResult {
    writeCostCache(
      recent,
      key,
      result,
      result.kind === "take" ? result.take.track.values.buffer.byteLength : 0,
    );
    return result;
  }

  async function verdicts(
    key: string,
    composition: IPlaygroundComposition,
  ): Promise<IPlaygroundVerdicts> {
    let builder: ITakeSlot | null = null;
    for (const [slot, built] of builders) if (built === key) builder = slot;
    const answer: ITakeResponse = await enqueue(
      { kind: "verdicts", id: next++, composition },
      builder,
      key,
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
    answer: Promise<ITakeResult>,
    signal: AbortSignal | undefined,
    job?: ITakeJob,
  ): Promise<ITakeResult> {
    // A caller without a signal waits to the end, so it keeps the take queued.
    if (job !== undefined) job.waiting++;
    if (signal === undefined) return answer;
    return new Promise(
      (
        resolve: (result: ITakeResult) => void,
        reject: (error: unknown) => void,
      ): void => {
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
          (result: ITakeResult): void => {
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

  /** Queue a request and start whatever the pool can take. */
  function enqueue(
    request: ITakeRequest,
    owner: ITakeSlot | null,
    key: string,
  ): { job: ITakeJob; response: Promise<ITakeResponse> } {
    let job!: ITakeJob;
    const response: Promise<ITakeResponse> = new Promise(
      (
        resolve: (response: ITakeResponse) => void,
        reject: (error: Error) => void,
      ): void => {
        job = { request, key, owner, waiting: 0, answer: resolve, fail: reject };
      },
    );
    queue.push(job);
    dispatch();
    return { job, response };
  }

  /** Hand every queued request a worker can take to one, in the queue's order. */
  function dispatch(): void {
    for (const job of [...queue]) {
      let slot: ITakeSlot | undefined;
      if (job.owner !== null && pool.includes(job.owner)) {
        // A verdict waits for the worker that keeps its performance.
        if (job.owner.job !== null) continue;
        slot = job.owner;
      } else
        slot =
          pool.find((s: ITakeSlot): boolean => s.job === null) ??
          (pool.length < host.limit() ? spawn() : undefined);
      if (slot === undefined) return;
      queue.splice(queue.indexOf(job), 1);
      slot.job = job;
      slot.worker.postMessage(job.request);
    }
  }

  /** Start one worker; a worker that throws outside an answer is replaced. */
  function spawn(): ITakeSlot {
    const made: ITakeSlot = {
      worker: host.spawn(
        (response: ITakeResponse): void => {
          const job: ITakeJob | null = made.job;
          made.job = null;
          if (job !== null) {
            if (response.kind === job.request.kind) {
              builders.delete(made);
              builders.set(made, job.key);
            }
            job.answer(response);
          }
          dispatch();
        },
        // Its request fails and the queue goes on.
        (message: string): void => {
          pool.splice(pool.indexOf(made), 1);
          builders.delete(made);
          made.worker.terminate();
          made.job?.fail(new Error(message));
          made.job = null;
          dispatch();
        },
      ),
      job: null,
    };
    pool.push(made);
    return made;
  }

  /** The caller stopped waiting before its result arrived. */
  function aborted(): DOMException {
    return new DOMException("The view stopped waiting", "AbortError");
  }

  return { take, verdicts };
}
