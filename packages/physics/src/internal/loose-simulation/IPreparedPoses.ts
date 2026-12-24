import type { ILooseDrive } from "./ILooseDrive";
import type { ILooseLatch } from "./ILooseLatch";
import type { ILooseLock } from "./ILooseLock";
import type { ILoosePose } from "./ILoosePose";
import type { ILooseRelation } from "./ILooseRelation";

/** What binds the coordinates of loose joints to others. */
export interface IPreparedPoses {
  /** The coordinates of each body with loose joints. */
  readonly poses: readonly ILoosePose[];

  /** What always holds between coordinates. */
  readonly relations: readonly ILooseRelation[];

  /** Those that others free. */
  readonly latches: readonly ILooseLatch[];

  /** Those that are locked for a time. */
  readonly locks: readonly ILooseLock[];

  /** Those that are driven toward a played motion. */
  readonly drives: readonly ILooseDrive[];

  /**
   * Loose coordinates of which a bound of one pushes the others too, so that all of them share blocks
   * of the system.
   */
  readonly mates: readonly (readonly number[])[];
}
