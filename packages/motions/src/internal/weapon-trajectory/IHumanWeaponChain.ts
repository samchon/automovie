import type {
  IAutoMovieMotionWeaponPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanWeaponRecord } from "./HumanWeaponRecord";
import type { IHumanWeaponTableRead } from "./IHumanWeaponTableRead";

/**
 * A limb's capsules.
 */
export interface IHumanWeaponChain {
  /**
   * One id per capsule, from the trunk outward.
   */
  ids: readonly string[];

  /**
   * The limb that carries them.
   */
  limb: IAutoMovieMotionWeaponPath["limb"];

  /**
   * The radii at each capsule's two axis ends, metres: equal for a capsule of
   * one radius, unequal for a tapered capsule, as a limb narrows from one
   * joint's girth to the next.
   */
  radii: readonly ChainRadiiItem[];

  /**
   * Film second they become live.
   */
  start: number;

  /**
   * Film second they stop being live.
   */
  end: number;

  /**
   * The reader of the record the ends are read on: kept ends hold while it
   * returns the same object.
   */
  on: HumanWeaponRecord;

  /**
   * The capsules' axis ends at a film second, one more than the capsules:
   * capsule `i` runs from end `i` to end `i + 1`.
   *
   * @param t The film time.
   * @returns World metres.
   */
  ends(t: number): readonly IAutoMovieVector3[];

  /**
   * The same ends with the limb's fits continued from a neighbouring second's
   * and their seeds returned (`humanWeaponTableReader`); the capsules
   * read the trajectory through it when it is given.
   */
  read?: IHumanWeaponTableRead;
}

/**
 * A chain capsule's radii at its two axis ends, metres.
 */
type ChainRadiiItem = readonly [number, number];
