import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The record of `IBACKSEntryItem`'s site.
 */
export type IBACKSEntryItem = {
  pitch: number;
  joints: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  >;
};
