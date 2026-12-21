import type {
  IPlaygroundComposition,
  ITakeRequest,
  ITakeResponse,
  IVerdictsReady,
} from "@automovie/gallery";
import type { ITakeResult } from "../../structures/ITakeResult";
import type { ITakeClient } from "./ITakeClient";
import type { ITakeJob } from "./ITakeJob";
import type { ITakePending } from "./ITakePending";

/**
 * Compute one request at a time. Concurrent callers share pending work by key,
 * without memoizing settled compiler results across independent requests.
 *
 * @param load Load the computation on demand, yielding between requests.
 */
export function createTakeClient(
  load: () => Promise<(request: ITakeRequest) => ITakeResponse>,
): ITakeClient {
  const queue: ITakeJob[] = [];
  const pending: Map<string, ITakePending> = new Map();
  let running: boolean = false;

  function take(
    identity: string,
    composition: IPlaygroundComposition,
    fps: number,
    signal?: AbortSignal,
    preview: boolean = false,
  ): Promise<ITakeResult> {
    if (signal?.aborted === true) return Promise.reject(aborted());
    const key = takeKey(identity, preview);

    let entry: ITakePending | undefined = pending.get(key);
    if (entry === undefined) {
      const { job, response }: { job: ITakeJob; response: Promise<ITakeResponse> } =
        enqueue({ kind: "take", composition, fps, ...(preview ? { preview } : {}) });
      const made: ITakePending = {
        job,
        result: response
          .then((answer: ITakeResponse): ITakeResult => {
            if (answer.kind === "take")
              return { kind: "take", take: answer.take };
            if (answer.kind === "refusal")
              return { kind: "refusal", refusal: answer.refusal, value: answer.value };
            throw new Error(
              answer.kind === "error"
                ? answer.message
                : `The calculation answered a take with ${answer.kind}`,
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

  async function verdicts(
    composition: IPlaygroundComposition,
  ): Promise<IVerdictsReady["verdicts"]> {
    const answer: ITakeResponse = await enqueue({ kind: "verdicts", composition }).response;
    if (answer.kind === "verdicts") return answer.verdicts;
    throw new Error(
      answer.kind === "error"
        ? answer.message
        : `The calculation answered verdicts with ${answer.kind}`,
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

  function enqueue(
    request: ITakeRequest,
  ): { job: ITakeJob; response: Promise<ITakeResponse> } {
    let job!: ITakeJob;
    const response: Promise<ITakeResponse> = new Promise((answer, fail): void => {
      job = { request, waiting: 0, answer, fail };
    });
    queue.push(job);
    if (!running) void dispatch();
    return { job, response };
  }

  async function dispatch(): Promise<void> {
    running = true;
    while (queue.length > 0) {
      const job: ITakeJob = queue[0]!;
      try {
        const compute = await load();
        // The last view can leave while the module loads.
        if (queue[0] !== job) continue;
        queue.shift();
        job.answer(compute(job.request));
      } catch (error) {
        if (queue[0] === job) queue.shift();
        job.fail(error);
      }
    }
    running = false;
  }

  /** The caller stopped waiting before its result arrived. */
  function aborted(): DOMException {
    return new DOMException("The view stopped waiting", "AbortError");
  }

  return { take, verdicts };
}

/** A preview can carry motion from a refusal, so it owns a distinct in-flight key. */
function takeKey(identity: string, preview: boolean): string {
  return `${preview ? "preview" : "take"}:${identity}`;
}
