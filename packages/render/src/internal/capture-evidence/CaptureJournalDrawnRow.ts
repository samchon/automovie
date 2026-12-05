import type { IAutoMovieCaptureCellRecord } from "@automovie/interface";

/** The row of a drawn still. */
export type CaptureJournalDrawnRow = IAutoMovieCaptureCellRecord.ICellMetadata &
  IAutoMovieCaptureCellRecord.IDrawn;
