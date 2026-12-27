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
  return {
    observe: ({ name, type }: IAutoMovieCompilerExecution): void => {
      const key: string = `${name}.${type}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
      pending.set(key, (pending.get(key) ?? 0) + 1);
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
    /** Give this to every session whose work counts. */
    readonly observe: IAutoMovieCompilerExecution.Observe;

    /** How often each work was done until now. Work that was never done has no entry. */
    read(): Readonly<Record<string, number>>;

    /** Take the work of one interval without losing it from the total. */
    workSinceLast(): Readonly<Record<string, number>>;
  }
}
