import type { IAutoMovieCompilerExecution } from "@automovie/compiler";

/**
 * Count the work that sessions tell, each kind by the name of its query or service and what
 * was done with it, such as `stagingCompilation.pose.execute`.
 */
export function countWork(): countWork.ICounter {
  const counts: Map<string, number> = new Map();
  return {
    observe: ({ name, type }: IAutoMovieCompilerExecution): void => {
      const key: string = `${name}.${type}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    },
    read: (): Readonly<Record<string, number>> =>
      Object.fromEntries([...counts].sort(([a]: [string, number], [b]: [string, number]): number =>
        a < b ? -1 : a > b ? 1 : 0)),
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
  }
}
