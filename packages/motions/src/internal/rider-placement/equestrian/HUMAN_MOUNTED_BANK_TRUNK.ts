import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The trunk joints the descent sets upright: their flexion and lateral bend
 * zeroed, their twist kept.
 */
export const HUMAN_MOUNTED_BANK_TRUNK: readonly AutoMovieHumanoidBone[] = ["spine", "chest"];
