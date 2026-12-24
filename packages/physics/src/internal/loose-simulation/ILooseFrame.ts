import type { ILooseFault } from "./ILooseFault";
import type { ILooseSample } from "./ILooseSample";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";

/** A stretch of at most a sixtieth of a second that was stepped as one. */
export interface ILooseFrame {
  /** First second. */
  readonly start: number;

  /** Last second. */
  readonly end: number;

  /** Equal parts into which it was divided. An impact divides a part once more. */
  readonly count: number;

  /**
   * The state at the begin and after each step. An impact leaves two of one second, before
   * and after it.
   */
  readonly states: readonly ILooseSample[];

  /** The steps in order. While everything rests those of its first frame, for what is borne. */
  readonly steps: readonly ILooseStep[];

  /** The state at the end. */
  readonly state: ILooseState;

  /** What holds at the end. It differs from before when a hold let go. */
  readonly span: ILooseSpan;

  /** Greatest depth of a touch, metres. */
  readonly depth: number;

  /** Why even the finest steps do not keep the laws here, or `null` when they do. */
  readonly fault: ILooseFault | null;
}
