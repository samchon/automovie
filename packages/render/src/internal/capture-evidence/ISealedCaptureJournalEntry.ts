import type { ICaptureJournalEntry } from "./ICaptureJournalEntry";

/** An entry as written, sealed by the digest of its content's JSON. */
export interface ISealedCaptureJournalEntry {
  /** The digest of the entry's JSON. */
  seal: string;

  /** The entry. */
  entry: ICaptureJournalEntry;
}
