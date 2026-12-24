import type { ILooseSample } from "./ILooseSample";

/** The points of one cord over one frame, in the axes in which they are stored. */
export interface ILooseTrack {
  /** First second. */
  readonly start: number;

  /** Last second. */
  readonly end: number;

  /** Number of the stretch between two known seconds to which it belongs. */
  readonly span: number;

  /** Equal parts into which the frame was divided. */
  readonly count: number;

  /** The computed states in order. An impact leaves two of one second. */
  readonly states: readonly Pick<ILooseSample, "second" | "places" | "speeds">[];
}
