import type { ILooseLapPair } from "./ILooseLapPair";

/** What two cords do to each other at one place at the end of a step. */
export interface ILooseLapTouch {
  /** The pair. */
  readonly pair: ILooseLapPair;

  /** Metres by which both overlap beyond what they did at the begin, or by which a stuck place gave way. Behind a measured layer what the firm part gives. */
  readonly depth: number;

  /** What {@link ILooseLap.anchor} is from now on. */
  readonly anchor: readonly [number, number, number];

  /** Shares of both pieces at which they touch. */
  readonly feet: readonly [number, number];

  /** Whether both meet in this step with a speed that something firm ends at once. */
  readonly strikes: boolean;

  /** Whether the friction of a touch in motion counts there from now on. */
  readonly slides: boolean;

  /** Whether that is another one than in this step. */
  readonly turns: boolean;

  /** Where they touch, metres in the world. */
  readonly place: readonly [number, number, number];

  /** Unit direction from the first cord of the cross to the second one. */
  readonly normal: readonly [number, number, number];

  /** Metres per second of the first against the second at the begin of the step. */
  readonly approach: readonly [number, number, number];

  /** Newtons that the second one receives. */
  readonly force: readonly [number, number, number];
}
