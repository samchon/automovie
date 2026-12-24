import type { IAutoMovieRigLooseCord } from "@automovie/interface";

import type { ILooseMatter } from "./ILooseMatter";

/** One cord, whose pieces stand among those of all cords. */
export interface ILooseCord extends ILooseMatter {
  /** What the rig declares. */
  readonly cord: IAutoMovieRigLooseCord;

  /** Number of its first piece among all pieces. */
  readonly start: number;

  /** How many pieces it has. */
  readonly pieces: number;

  /** Its points among all points, those that still hang together in one list each. */
  readonly strands: readonly (readonly number[])[];
}
