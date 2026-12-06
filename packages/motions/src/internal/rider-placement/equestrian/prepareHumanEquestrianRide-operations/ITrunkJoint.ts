import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * One trunk joint's ranges, prepared: the flexion and the bend each add an
 * offset within the body's angle range, and where its twist ends on a look.
 */
export interface ITrunkJoint {
  bone: AutoMovieHumanoidBone;
  weight: number;
  flexion: (start: number, delta: number) => number;
  abduction: (start: number, delta: number) => number;
  end: number | undefined;
}
