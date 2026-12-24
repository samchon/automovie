import type { IAutoMovieSubjectBox } from "@automovie/interface";

/** A part swept over a span: its id, swept box and travel. */
export interface ICandidatesSweptItem {
  id: string;
  box: IAutoMovieSubjectBox;
  moved: number;
  group?: string;
}
