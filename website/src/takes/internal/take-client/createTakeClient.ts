import type {
  IPlaygroundComposition,
  ITake,
  ITakeRequest,
  ITakeResponse,
  IVerdictsReady,
} from "@automovie/gallery";
import type { ITakeResult } from "../../structures/ITakeResult";
import type { ICostCache } from "../cost-cache/ICostCache";
import { readCostCache } from "../cost-cache/readCostCache";
import { writeCostCache } from "../cost-cache/writeCostCache";
import type { ITakeClient } from "./ITakeClient";
import type { ITakeJob } from "./ITakeJob";
import type { ITakePending } from "./ITakePending";

/**
 * Compute one request at a time. Callers share pending work by key.
 * Only completed takes and refusals count against the cache budgets.
 *
 * @param load Load the computation on demand, yielding between requests.
 * @param recent The cache of settled results.
 */
export function createTakeClient(
  load: () => Promise<(request: ITakeRequest) => ITakeResponse>,
  recent: ICostCache<ITakeResult>,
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
    const cached: ITakeResult | undefined = readCostCache(recent, key);
    if (cached !== undefined)
      return follow(key, Promise.resolve(cached), signal);

    let entry: ITakePending | undefined = pending.get(key);
    if (entry === undefined) {
      const { job, response }: { job: ITakeJob; response: Promise<ITakeResponse> } =
        enqueue({ kind: "take", composition, fps, ...(preview ? { preview } : {}) });
      const made: ITakePending = {
        job,
        result: response
          .then((answer: ITakeResponse): ITakeResult => {
            if (answer.kind === "take")
              return retain(key, { kind: "take", take: answer.take });
            if (answer.kind === "refusal")
              return retain(key, { kind: "refusal", refusal: answer.refusal, value: answer.value });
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

  /** Enter a settled result at the cost of its recorded motion data. */
  function retain(key: string, result: ITakeResult): ITakeResult {
    const value = result.kind === "take" ? result.take : result.value;
    writeCostCache(
      recent,
      key,
      result,
      value === null ? 0 : takeCost(value),
    );
    return result;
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

/** A preview can retain motion from a refusal, so it owns a different cache entry. */
function takeKey(identity: string, preview: boolean): string {
  return `${preview ? "preview" : "take"}:${identity}`;
}

/** Count the data retained by one cached take, including shared mesh topology once. */
function takeCost(take: ITake): number {
  let bytes: number = take.track.values.buffer.byteLength;
  const arrays: Set<readonly unknown[]> = new Set();
  function add(data: readonly unknown[] | null, recordBytes: number = 0): void {
    if (data === null || arrays.has(data)) return;
    arrays.add(data);
    // Each slot stores a number or reference. Include any records the array owns.
    bytes += 32 + (8 + recordBytes) * data.length;
  }
  for (const track of take.water ?? []) {
    add(track.topology.uvs);
    add(track.topology.indices);
    for (const { mesh, flow } of track.surfaces) {
      add(mesh.positions);
      add(mesh.normals);
      add(flow);
    }
    for (const spray of track.spray ?? [])
      bytes += (spray?.particles.length ?? 0) * 96;
  }
  if (take.garment) {
    const { topology, start, motion } = take.garment;
    add(start);
    if (motion.type === "bend") {
      add(motion.ring);
      add(motion.shin);
    }
    add(topology.flat, 32 + 2 * 8);
    add(topology.panels);
    add(topology.masses);
    add(topology.indices);
    add(topology.particles);
    add(topology.seams, 32 + 4 * 8);
    for (const seam of topology.seams) {
      add(seam.a);
      add(seam.b);
      add(seam.notches);
    }
    add(topology.rims, 32 + 2 * 8);
    for (const rim of topology.rims) {
      add(rim.particles);
      add(rim.names);
    }
  }
  const softTracks = take.cloth === undefined
    ? take.textiles ?? []
    : [take.cloth, ...(take.textiles ?? [])];
  for (const { topology, frames } of softTracks) {
    add(topology.uvs);
    add(topology.indices);
    if (topology.physicalVertices) {
      add(topology.physicalVertices.vertices);
      // Each physical point owns an id and a reference to the shared domain.
      add(topology.physicalVertices.sources, 32 + 2 * 8);
    }
    for (const { mesh } of frames) {
      add(mesh.positions);
      add(mesh.normals);
    }
  }
  for (const fracture of take.fractures ?? [])
    for (const { geometry } of fracture.parts)
      if (geometry.type === "mesh") {
        add(geometry.mesh.indices);
        add(geometry.mesh.uvs);
        add(geometry.mesh.positions);
        add(geometry.mesh.normals);
      }
  return bytes;
}
