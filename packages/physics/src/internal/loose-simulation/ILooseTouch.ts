import type { ILooseLoad } from "./ILooseLoad";
import type { ILoosePair } from "./ILoosePair";

/** What one point or piece does at a solid at the end of a step. */
export interface ILooseTouch {
  /** The pair. */
  readonly pair: ILoosePair;

  /** Metres by which both overlap beyond what they did at the begin, or by which a stuck place gave way. Behind a measured layer what the firm part gives. */
  readonly depth: number;

  /** Where it holds to the solid from now on, or how far a piece has drawn its spring, in the axes of the link. */
  readonly anchor: readonly [number, number, number];

  /** Whether both meet in this step with a speed that something firm ends at once. */
  readonly strikes: boolean;

  /** Whether the friction of a touch in motion counts there from now on. */
  readonly slides: boolean;

  /** Whether that is another one than in this step. */
  readonly turns: boolean;

  /** Unit direction from the cord to the solid. */
  readonly normal: readonly [number, number, number];

  /** Metres per second of the cord against the solid there at the begin of the step. */
  readonly approach: readonly [number, number, number];

  /** Endpoint weights at the contact on a cord piece, reused by rebound. */
  readonly shares?: readonly number[];

  /** What the solid receives. */
  readonly load: ILooseLoad;
}
