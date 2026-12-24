import type { IAutoMovieRigMaterial } from "@automovie/interface";

/** What two parts do where they meet, for a while. */
export interface ILooseRule {
  /** Number of the statement, or -1 when nobody stated anything. */
  readonly statement: number;

  /** Whether they meet, stay together at the first touch, or pass. */
  readonly kind: "meets" | "sticks" | "passes";

  /** Coefficient of friction, or `null` when both materials do not tell it. */
  readonly friction: number | null;

  /** Share of the closing speed with which both part, or `null` when both materials do not tell it. */
  readonly restitution: number | null;

  /** Whether somebody stated that share, so that it is reached exactly. */
  readonly stated: boolean;

  /** Metres for each newton, or `null` when nothing is known and the steps choose. */
  readonly give: number | null;

  /** Measured layers of both sides that are pressed one behind the other, beside `give`. */
  readonly layers: readonly IAutoMovieRigMaterial.IPressed[];

  /** Newtons against the way through the other, 0 for none. */
  readonly resists: number;

  /** Newtons at which a pair that sticks lets go, or `null`. */
  readonly breaks: number | null;
}
