import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieRasterImage,
} from "@automovie/interface";

import type { CaptureJournalDrawnRow } from "./CaptureJournalDrawnRow";

/** A reused still: its bytes, decoded pixels, row and diagnostics. */
export interface ICaptureJournalReuse {
  bytes: Uint8Array;
  picture: IAutoMovieRasterImage;
  row: CaptureJournalDrawnRow;
  diagnostics: IAutoMovieInspectionDiagnostics | undefined;
}
