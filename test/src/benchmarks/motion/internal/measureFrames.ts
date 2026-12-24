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
    heapUsedBeforeBytes,
    heapUsedAfterBytes: process.memoryUsage().heapUsed,
  };
}

export declare namespace measureFrames {
  export interface IFrameTiming extends ITiming {
    readonly frames: number;
    readonly p50Ms: number;
    readonly p95Ms: number;
    readonly p99Ms: number;
    readonly heapUsedBeforeBytes: number;
    readonly heapUsedAfterBytes: number;
  }
}
