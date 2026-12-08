import type {
  IAutoMovieBone,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IJoint } from "./IJoint";

/**
 * One bone of the rig, as a solved pose is read on it.
 */
export interface ILink {
  /** The bone. */
  bone: IAutoMovieBone;

  /** Its index. */
  index: number;

  /** Its parent's index; none for a root. */
  above: number | undefined;

  /** The place of its segment in the profile; none for a welded bone. */
  segment: number | undefined;

  /** The joint its segment hangs on; none for the profile's root. */
  joint: IJoint | undefined;

  /** Its rest rotation, inverted. */
  inverse: IAutoMovieQuaternion;

  /** Its clinical rests: flexion, abduction and twist, degrees. */
  neutral: readonly [number, number, number];
}
