import type { IAutoMovieWorkObserver } from "@automovie/interface";

/** Reserve each temporary binary64 buffer before allocation and return it when the calculation ends. */
export function withFlightScratch<T>(
  work: IAutoMovieWorkObserver | undefined,
  run: (allocate: (length: number) => Float64Array) => T,
): T {
  if (!work) return run(allocate);
  const releases: (() => void)[] = [];
  try {
    return run((length: number): Float64Array => {
      releases.push(work.reserve(length * Float64Array.BYTES_PER_ELEMENT));
      return allocate(length);
    });
  } finally {
    for (let i = releases.length - 1; i >= 0; --i) releases[i]!();
  }
}

function allocate(length: number): Float64Array {
  return new Float64Array(length);
}
