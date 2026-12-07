import type { IAutoMovieMotionHumanCustodyJuggledBeat } from "@automovie/interface";

/** One booked throw and its catch on the full action clock. */
export interface IBeat {
  beat: IAutoMovieMotionHumanCustodyJuggledBeat;
  release: number;
  caught: number | undefined;
}
