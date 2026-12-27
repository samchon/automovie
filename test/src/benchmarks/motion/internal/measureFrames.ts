import type { ITiming } from "./ITiming.ts";
import { measure } from "./measure.ts";
import { percentile } from "./percentile.ts";

/**
 * Time each of a run of repeated reads.
 *
 * @param warmup Reads made before the measured ones, so that compiled code is
 *   measured. None when a read changes what the next one does.
 */
export function measureFrames(
  read: (time: number) => void,
  times: readonly number[],
  warmup: number = 12,
  budgetMs?: number,
): measureFrames.IFrameTiming {
  for (const time of times.slice(0, warmup)) read(time);
  const frames: number[] = new Array<number>(times.length).fill(0);
  const heapUsedBeforeBytes: number = process.memoryUsage().heapUsed;
  const { timing } = measure((): void => {
    for (let index: number = 0; index < times.length; ++index) {
      const before: number = performance.now();
      read(times[index]!);
      frames[index] = performance.now() - before;
    }
  });
  return {
    ...timing,
    frames: times.length,
    p50Ms: percentile(frames, 0.5),
    p95Ms: percentile(frames, 0.95),
    p99Ms: percentile(frames, 0.99),
    maxMs: percentile(frames, 1),
    ...(budgetMs !== undefined && {
      budgetMs,
      missedFrames: frames.filter((duration) => duration > budgetMs).length,
    }),
    heapUsedBeforeBytes,
    heapUsedAfterBytes: process.memoryUsage().heapUsed,
  };
}

/** The result of {@link measureFrames}. */
export declare namespace measureFrames {
  /** The times of all measured reads together, and how the single ones spread. */
  export interface IFrameTiming extends ITiming {
    /** How many reads were measured. */
    readonly frames: number;

    /** Milliseconds that half of the reads did not exceed. */
    readonly p50Ms: number;

    /** Milliseconds that 95 of 100 reads did not exceed. */
    readonly p95Ms: number;

    /** Milliseconds that 99 of 100 reads did not exceed. */
    readonly p99Ms: number;

    /** Slowest measured read, excluding warm-up. */
    readonly maxMs: number;

    /** Per-frame deadline, if the caller supplied one. */
    readonly budgetMs?: number;

    /** Reads strictly exceeding that deadline. */
    readonly missedFrames?: number;

    /** Bytes of the JavaScript heap in use before the first measured read. */
    readonly heapUsedBeforeBytes: number;

    /** Bytes of the JavaScript heap in use after the last read. No collection is forced. */
    readonly heapUsedAfterBytes: number;
  }
}
