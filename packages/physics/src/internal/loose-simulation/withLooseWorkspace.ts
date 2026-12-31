import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { ILooseWorkspace } from "./ILooseWorkspace";

/** Keep numeric buffers reserved through one calculation, including its retries. */
export function withLooseWorkspace<T>(
  work: IAutoMovieWorkObserver | undefined,
  run: (workspace: ILooseWorkspace | undefined) => T,
): T {
  if (!work) return run(undefined);
  const releases: (() => void)[] = [];
  let active: Set<() => void> | undefined;
  const bytes = (count: number): void => {
    if (count > 0) releases.push(work.reserve(count));
  };
  try {
    return run({
      work,
      bytes,
      retain(size: number): () => void {
        const release = work.reserve(size);
        active ??= new Set();
        const held = active;
        // The observer may return the same release function for two buffers.
        function finish(): void {
          if (held.delete(finish)) release();
        }
        held.add(finish);
        return finish;
      },
      doubles(count: number): void {
        bytes(count * Float64Array.BYTES_PER_ELEMENT);
      },
    });
  } finally {
    if (active) for (const finish of active) finish();
    for (let i: number = releases.length - 1; i >= 0; --i) releases[i]!();
  }
}
