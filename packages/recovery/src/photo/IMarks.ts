import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IEdges } from "./IEdges";

export interface IMarks {
  /** Image rows by landmark. */
  levels: Partial<Record<string, number>>;

  /** Image points by landmark, where the column is known too. */
  points?: Partial<Record<string, Readonly<AutoMovieVector2Tuple>>>;

  /** Outline edges by width measure or section. */
  spans: Partial<Record<string, IEdges>>;

  /** True length of a reference object in millimetres. */
  length?: number;

  /** The reference object's length on the photo. */
  pixels?: number;
}
