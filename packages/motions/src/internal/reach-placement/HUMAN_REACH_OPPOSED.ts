import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Half a turn about a frame's own +Z: the turn that opposes an effector's +Y
 * to a target's while keeping its +Z.
 */
export const HUMAN_REACH_OPPOSED: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: 1,
  w: 0,
};
