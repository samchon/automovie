import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** A bone and its clinical angles at a pulse's value of 1, degrees. */
export type IBoneAngles = readonly [
  AutoMovieHumanoidBone,
  readonly [number, number, number],
];
