import type { IPrepareTravelHumanRootBound as IBound } from "./IPrepareTravelHumanRootBound";

/**
 * A track that moves the root.
 */
export interface IPrepareTravelHumanRootMoving {
  /** Its window's first second. */
  start: number;

  /** Its last. */
  end: number;

  /** What bounds its travel over a span; unbounded when absent. */
  bound: IBound | undefined;
}
