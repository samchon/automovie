import type {
  IAutoMovieCaptureCell,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import type { CaptureJournalDrawnRow } from "./CaptureJournalDrawnRow";
import type { ICaptureJournalReuse } from "./ICaptureJournalReuse";

/** What a run does with its journal. */
export interface ICaptureJournal {
  /** Every entry name, claimed with the stills. */
  names: string[];

  /** The cell's proven still, or null when it must be drawn. */
  reuse(cell: IAutoMovieCaptureCell): Promise<ICaptureJournalReuse | null>;

  /** Journal a still just written. */
  record(
    cell: IAutoMovieCaptureCell,
    row: CaptureJournalDrawnRow,
    diagnostics: IAutoMovieInspectionDiagnostics | undefined,
  ): Promise<void>;

  /** Remove every entry before the complete record. */
  clear(): Promise<void>;
}
