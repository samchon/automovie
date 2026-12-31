import type { ILagCourse } from "./ILagCourse";
import type { ILagSum } from "./ILagSum";
import type { ILooseState } from "./ILooseState";

/** How far a step of the lag can leave its law. */
export interface ILagMiss {
  /** Metres for what does not follow, which no division of the step changes. */
  readonly held: number;

  /** Whether a division of the step can bring the bound down. */
  readonly divides: boolean;

  /**
   * Bound how far a part of the step can leave the law that goes on from the state at its begin, metres.
   *
   * @param course Where all points would hang over the part.
   * @param seconds Length of the part.
   */
  readonly part: (state: Pick<ILooseState, "places" | "speeds">, course: ILagCourse, seconds: number) => number;

  /**
   * Carry the errors of all points over an accepted part of the step, and bound how far it can leave the law that goes on from the
   * begin of the request, metres.
   *
   * @param state The computed state at its begin, as the part before left it.
   * @param sum The errors at the begin, which become those at the end. They count for nothing behind an answer of `Infinity`.
   */
  readonly carry: (state: Pick<ILooseState, "places" | "speeds">, course: ILagCourse, seconds: number, sum: ILagSum) => number;
}
