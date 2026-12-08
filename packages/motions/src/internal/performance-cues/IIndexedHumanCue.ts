import type { IAutoMovieScheduleCue } from "@automovie/interface";

/** A collected cue and its order before sorting by film time. */
export type IIndexedHumanCue = { cue: IAutoMovieScheduleCue; order: number };
