import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { CaptureJournalDrawnRow } from "./CaptureJournalDrawnRow";

/** What a reused still restores. */
export interface ICaptureJournalContent {
  /** The still's complete row. */
  row: CaptureJournalDrawnRow;

  /** The cell's diagnostics packet, when it has one. */
  diagnostics?: IAutoMovieInspectionDiagnostics;
}
