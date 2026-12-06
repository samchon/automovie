import type { IAutoMovieSubjectBox } from "@automovie/interface";

/** A part swept over a span: its id, swept box, travel and thickness. */
export interface ICandidatesSweptItem {
  id: string;
  box: IAutoMovieSubjectBox;
  moved: number;
  thickness: number;
  group?: string;
}
