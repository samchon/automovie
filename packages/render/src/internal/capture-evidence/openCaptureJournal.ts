import type {
  IAutoMovieCaptureCell,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieRunCaptureProps,
} from "@automovie/interface";

import { CAPTURE_JOURNAL_VERSION } from "./CAPTURE_JOURNAL_VERSION";
import type { CaptureJournalDrawnRow } from "./CaptureJournalDrawnRow";
import type { ICaptureJournal } from "./ICaptureJournal";
import type { ICaptureJournalContent } from "./ICaptureJournalContent";
import type { ICaptureJournalEntry } from "./ICaptureJournalEntry";
import type { ICaptureJournalReuse } from "./ICaptureJournalReuse";
import { captureJournalEntryName } from "./captureJournalEntryName";
import { digestCaptureJournalText } from "./digestCaptureJournalText";
import { proveCaptureJournalEntry } from "./proveCaptureJournalEntry";
import { spellCaptureJournalNumbers } from "./spellCaptureJournalNumbers";

/**
 * The resume journal of one capture: an entry `<cell>.resume.json` per drawn
 * still, and the proof that lets a later run of the same capture reuse it.
 *
 * The capture identity digests everything that decides a still's pixels and
 * row: the plan with its subject, request, times, cells and layout, the
 * revision, the match mode, the record section and the host's source digest.
 * An entry carries that identity, the still's complete row and its cell's
 * diagnostics packet, sealed by a digest of the entry's own JSON.
 *
 * The storage port has no rename, so the seal is what makes an entry atomic:
 * the still is written before its entry, a write torn by a kill fails the
 * seal, and a still torn while being redrawn no longer hashes to the SHA-256
 * an older entry records. Either way the cell is drawn again. JSON written by
 * `JSON.stringify` parses back to values that stringify to the same text, so
 * the seal and the reused row repeat the original bytes exactly.
 *
 * JSON spells `Infinity` and `-Infinity` as `null` and `-0` as `0`, and the
 * reduced audit reads the packets before any JSON: a witness ranked
 * `Infinity` is the worst of its episode, and one read back as `null` ranks
 * below all. So the entry lists every such number beside the JSON, as its
 * path and spelling, and a reused entry is restored to the values the draw
 * gave.
 */
export function openCaptureJournal(
  props: IAutoMovieRunCaptureProps,
  resume: IAutoMovieRunCaptureProps.IResume,
): ICaptureJournal | null {
  if (resume.source === null) {
    if (resume.reuse)
      throw new Error(
        "Capture --resume needs the production in a git checkout, which proves the source each still was drawn from",
      );
    return null;
  }
  const { folder } = props;
  const identity: string = digestCaptureJournalText(
    JSON.stringify([
      CAPTURE_JOURNAL_VERSION,
      props.plan,
      props.revision,
      props.match,
      props.section ?? null,
      resume.source,
    ]),
  );
  return {
    names: props.plan.cells.map(captureJournalEntryName),
    reuse: async (
      cell: IAutoMovieCaptureCell,
    ): Promise<ICaptureJournalReuse | null> => {
      if (!resume.reuse) return null;
      const reused: ICaptureJournalReuse | null =
        await proveCaptureJournalEntry(folder, cell, identity);
      if (reused !== null) resume.reused?.(cell);
      return reused;
    },
    record: async (
      cell: IAutoMovieCaptureCell,
      row: CaptureJournalDrawnRow,
      diagnostics: IAutoMovieInspectionDiagnostics | undefined,
    ): Promise<void> => {
      const content: ICaptureJournalContent = {
        row,
        ...(diagnostics === undefined ? {} : { diagnostics }),
      };
      const entry: ICaptureJournalEntry = {
        identity,
        content,
        numbers: spellCaptureJournalNumbers(content),
      };
      // Write the same serialized entry the seal covers.
      const payload: string = JSON.stringify(entry);
      const seal: string = digestCaptureJournalText(payload);
      await folder.write(
        captureJournalEntryName(cell),
        `{"seal":${JSON.stringify(seal)},"entry":${payload}}`,
      );
    },
    clear: async (): Promise<void> => {
      for (const cell of props.plan.cells)
        await folder.remove(captureJournalEntryName(cell));
    },
  };
}
