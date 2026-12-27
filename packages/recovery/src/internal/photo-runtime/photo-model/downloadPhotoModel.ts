import { AutoMovieGeometryMath } from "@automovie/geometry";

const RETRYABLE_STATUSES: ReadonlySet<number> = new Set([
  429,
  500,
  502,
  503,
  504,
]);

/**
 * Download a file for as long as bytes keep arriving, retrying transient HTTP
 * status responses with bounded exponential backoff.
 *
 * A total time limit would refuse large files on slow connections, so only
 * silence ends an attempt: `idle` milliseconds without the response or its
 * next bytes. A host with another patience supplies its own loader instead.
 */
export async function downloadPhotoModel(
  url: string,
  init: RequestInit,
  idle: number = 30_000,
  retries: number = 4,
  backoffMs: number = 500,
): Promise<ArrayBuffer> {
  for (let attempt: number = 0; ; ++attempt) {
    const controller: AbortController = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onAbort = (): void => {
      controller.abort(init.signal?.reason);
    };
    if (init.signal?.aborted) controller.abort(init.signal.reason);
    else init.signal?.addEventListener("abort", onAbort, { once: true });
    function wait(): void {
      clearTimeout(timer);
      timer = setTimeout((): void => {
        controller.abort(
          new DOMException(
            `${url} sent nothing for ${idle} milliseconds`,
            "TimeoutError",
          ),
        );
      }, idle);
    }
    wait();
    let retryDelay: number | null = null;
    try {
      const response: Response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });
      if (!response.ok) {
        await response.body?.cancel();
        if (
          RETRYABLE_STATUSES.has(response.status) &&
          attempt < retries &&
          !init.signal?.aborted
        ) {
          retryDelay = retryAfterMs(response, idle, backoffMs, attempt);
        } else {
          throw new Error(
            `Photo model request failed (${response.status}): ${url}`,
          );
        }
      } else {
        if (response.body === null) return new ArrayBuffer(0);
        const arriving: ReadableStream<Uint8Array> = response.body.pipeThrough(
          new TransformStream<Uint8Array, Uint8Array>({
            transform(chunk, output): void {
              wait();
              output.enqueue(chunk);
            },
          }),
        );
        return await new Response(arriving).arrayBuffer();
      }
    } finally {
      clearTimeout(timer);
      init.signal?.removeEventListener("abort", onAbort);
    }
    if (retryDelay !== null) await pause(retryDelay, init.signal ?? undefined);
  }
}

/** Delay before the next attempt, bounded by `idle`. */
function retryAfterMs(
  response: Response,
  idle: number,
  backoffMs: number,
  attempt: number,
): number {
  const header: string | null = response.headers.get("retry-after");
  if (header !== null) {
    const trimmed: string = header.trim();
    // Retry-After is a decimal count of seconds or an HTTP date (RFC 9110, section 10.2.3).
    if (/^\d+$/.test(trimmed)) return Math.min(idle, Number(trimmed) * 1000);
    // A weekday distinguishes a date from a signed or fractional count.
    if (/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*[, ]/i.test(trimmed)) {
      const delay = Date.parse(trimmed) - Date.now();
      if (delay <= 0) return 0;
      if (delay > 0) return Math.min(idle, delay);
    }
  }
  return Math.min(idle, backoffMs * AutoMovieGeometryMath.pow(2, attempt));
}

/** Pause for `ms` milliseconds, ending early if `signal` aborts. */
function pause(ms: number, signal?: AbortSignal): Promise<undefined> {
  if (ms <= 0) return Promise.resolve(undefined);
  if (signal?.aborted) return Promise.reject(signal.reason);
  return new Promise<undefined>((resolve, reject): void => {
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(signal!.reason);
    };
    const timer: ReturnType<typeof setTimeout> = setTimeout((): void => {
      signal?.removeEventListener("abort", onAbort);
      resolve(undefined);
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
