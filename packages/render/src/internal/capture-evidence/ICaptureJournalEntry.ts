import type { CaptureJournalNumberSpelling } from "./CaptureJournalNumberSpelling";
import type { ICaptureJournalContent } from "./ICaptureJournalContent";

/** An entry: the capture it belongs to, and the still's row and diagnostics. */
export interface ICaptureJournalEntry {
  /** The capture identity digest. */
  identity: string;

  /** The still's row and diagnostics. */
  content: ICaptureJournalContent;

  /** The numbers JSON cannot spell, with their paths. */
  numbers: CaptureJournalNumberSpelling[];
}
