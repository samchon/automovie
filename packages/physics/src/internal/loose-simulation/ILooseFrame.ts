import type { ILooseCase } from "./ILooseCase";
import type { ILooseFault } from "./ILooseFault";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseSample } from "./ILooseSample";
import type { ILooseSevering } from "./ILooseSevering";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";

/** A stretch of at most a sixtieth of a second that was stepped as one. */
export interface ILooseFrame {
  /** First second. */
  readonly start: number;

  /** Last second. */
  readonly end: number;

  /** Equal parts into which it was divided. An impact divides a part once more. Those of a flight need not be equal. */
  readonly count: number;

  /**
   * The state at the begin and after each step. An impact leaves two of one second, before
   * and after it. All of them have the points that there are at the end. The way to a rest has none.
   */
  readonly states: readonly ILooseSample[];

  /** The steps in order. While everything rests those of its first frame, for what is borne. */
  readonly steps: readonly ILooseStep[];

  /** The request as each of these steps was made with it. A cut changes its meshes. */
  readonly cases: readonly ILooseCase[];

  /** What came apart in it. */
  readonly cuts: readonly ILooseSevering[];

  /** Where its points and pieces come from in the frame before, or `null` when they are the same. */
  readonly growth: ILooseGrowth | null;

  /** The request with the meshes at the end. */
  readonly one: ILooseCase;

  /** The state at the end. */
  readonly state: ILooseState;

  /** What holds at the end. It differs from before when a hold let go. */
  readonly span: ILooseSpan;

  /** Greatest depth of a touch, metres. */
  readonly depth: number;

  /** What its steps left by more than the tolerance, or `null`. */
  readonly fault: ILooseFault | null;

  /** The first sampled cell failure survives later recovery and unrelated residuals. */
  readonly cellFault?: ILooseFault;
}
