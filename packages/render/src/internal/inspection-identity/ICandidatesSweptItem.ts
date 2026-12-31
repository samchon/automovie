import type { IAutoMovieSubjectBox } from "@automovie/interface";

/** A part swept over a span: its id, swept box and whether it is known to move. */
export interface ICandidatesSweptItem {
  id: string;
  box: IAutoMovieSubjectBox;
  stirs: boolean;
  group?: string;
}
