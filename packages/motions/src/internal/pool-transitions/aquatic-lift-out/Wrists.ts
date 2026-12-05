import type { AutoMovieHumanSide, AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The victim's hand bone each rescuer hand grips at the wrist.
 */
export type Wrists = Readonly<Record<AutoMovieHumanSide, AutoMovieHumanoidBone>>;
