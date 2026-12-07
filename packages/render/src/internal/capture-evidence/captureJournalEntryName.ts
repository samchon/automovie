import type { IAutoMovieCaptureCell } from "@automovie/interface";

/** The journal entry file of one cell. */
export function captureJournalEntryName(
  cell: Pick<IAutoMovieCaptureCell, "name">,
): string {
  return `${cell.name}.resume.json`;
}
