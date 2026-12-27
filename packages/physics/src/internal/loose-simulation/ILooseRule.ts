import type { ILooseGuess } from "./ILooseGuess";
import type { ILooseLayer } from "./ILooseLayer";
import type { ILooseSide } from "./ILooseSide";
import type { prepareLayers } from "./prepareLayers";
import type { prepareSides } from "./prepareSides";

/** What two parts do where they meet, for a while. */
export interface ILooseRule {
  /** Number of the statement, or -1 when nobody stated anything. */
  readonly statement: number;

  /** Whether they meet, stay together at the first touch, or pass. */
  readonly kind: "meets" | "sticks" | "passes";

  /** Coefficient of friction of a touch that holds. */
  readonly friction: number;

  /** Coefficient of friction of a touch that slides, never above `friction`. */
  readonly sliding: number;

  /** Share of the closing speed with which both part. */
  readonly restitution: number;

  /** Which of these numbers are not told, or contradict each other, and what was taken for them. */
  readonly guesses: readonly ILooseGuess[];

  /** Whether somebody stated that share, so that it is reached exactly. */
  readonly stated: boolean;

  /** Damping ratio at which a pair that gives way leaves that share. */
  readonly ratio: number;

  /** Metres for each newton, or `null` when nothing is known and the steps choose. */
  readonly give: number | null;

  /** Measured layers of both sides that are pressed one behind the other, beside `give`. */
  readonly layers: readonly ILooseLayer[];

  /** Precomputed plateau tables for {@link layers}, built once when the rule is read. */
  readonly preparedLayers?: ReturnType<typeof prepareLayers>;

  /** What the material of each side tells, or `null` when a statement or nobody tells how both give way. */
  readonly sides: readonly [ILooseSide, ILooseSide] | null;

  /** Precomputed saturation tables for unlayered {@link sides}, built once when the rule is read. */
  readonly preparedSides?: ReturnType<typeof prepareSides>;

  /** Metres by which the force that bears a rolling body lies ahead of the touch. */
  readonly rolling: number;

  /** Which side goes on as if nothing had met it, 0 for the first and 1 for the second, or `null` when both answer. */
  readonly still: 0 | 1 | null;

  /** Newtons against the way through the other, 0 for none. */
  readonly resists: number;

  /** Newtons at which a pair that sticks lets go, or `null`. */
  readonly breaks: number | null;
}
