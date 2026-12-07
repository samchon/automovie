import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * A bone's three keys and each axis's bounds, low and high.
 */
export interface IHumanSwungLegBoneKeys {
  bone: AutoMovieHumanoidBone;
  first: readonly [number, number, number];
  last: readonly [number, number, number];
  peak: readonly [number, number, number];
  limits: readonly [
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
  ];
}
