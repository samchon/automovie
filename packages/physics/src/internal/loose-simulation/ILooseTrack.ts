import type { ILooseSample } from "./ILooseSample";

/** The points of one cord over one frame, in the axes in which they are stored. */
export interface ILooseTrack {
  /** First second. */
  readonly start: number;

  /** Last second. */
  readonly end: number;

  /** Number of the stretch between two known seconds to which it belongs. */
  readonly span: number;

  /** Whether speeds jump at its begin, so that no cubic goes over it from the frame before. Absent for no. */
  readonly jumps?: boolean;

  /**
   * The computed states in order. Consecutive distinct seconds delimit
   * Hermite intervals. An impact leaves two states at the same second
   * for the incoming and outgoing velocities.
   */
  readonly states: readonly Pick<ILooseSample, "second" | "places" | "speeds">[];
}
