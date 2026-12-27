import type { IAutoMovieCompilerExecution } from "@automovie/compiler";

/**
 * Count the work that sessions tell, each kind by the name of its query or service and what
 * was done with it, such as `stagingCompilation.pose.execute`.
 */
export function countWork(): countWork.ICounter {
  const counts: Map<string, number> = new Map();
  const pending: Map<string, number> = new Map();
  const snapshot = (
    entries: Map<string, number>,
  ): Readonly<Record<string, number>> =>
    Object.fromEntries(
      [...entries].sort(([a], [b]): number => a < b ? -1 : a > b ? 1 : 0),
    );
  function add(key: string, amount = 1, mode: "add" | "set" | "peak" = "add"): void {
    for (const map of [counts, pending]) {
      const prior = map.get(key) ?? 0;
      map.set(key, mode === "peak" ? Math.max(prior, amount)
        : mode === "set" ? amount : prior + amount);
    }
  }
  return {
    add,
    observe: ({ name, type }: IAutoMovieCompilerExecution): void => {
      const key: string = `${name}.${type}`;
      add(key);
    },
    read: () => snapshot(counts),
    workSinceLast: () => {
      const work = snapshot(pending);
      pending.clear();
      return work;
    },
  };
}

/** The result of {@link countWork}. */
export declare namespace countWork {
  /** What was counted so far, and the ear that hears it. */
  export interface ICounter {
    /** Receive operation counts and byte gauges from an instrumented source. */
    add(key: string, amount?: number, mode?: "add" | "set" | "peak"): void;

    /** Give this to every session whose work counts. */
    readonly observe: IAutoMovieCompilerExecution.Observe;

    /** How often each work was done until now. Work that was never done has no entry. */
    read(): Readonly<Record<string, number>>;

    /** Take the work of one interval without losing it from the total. */
    workSinceLast(): Readonly<Record<string, number>>;
  }
}
