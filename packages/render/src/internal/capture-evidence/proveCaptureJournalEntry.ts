import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureFolder,
} from "@automovie/interface";

import { readSha256Hex } from "../delivery-verification/readSha256Hex";
import { decodeRasterPng } from "../raster-processing/decodeRasterPng";
import type { CaptureJournalDrawnRow } from "./CaptureJournalDrawnRow";
import type { ICaptureJournalContent } from "./ICaptureJournalContent";
import type { ICaptureJournalReuse } from "./ICaptureJournalReuse";
import type { ISealedCaptureJournalEntry } from "./ISealedCaptureJournalEntry";
import { captureJournalEntryName } from "./captureJournalEntryName";
import { decodeSealedCaptureJournalEntry } from "./decodeSealedCaptureJournalEntry";
import { digestCaptureJournalText } from "./digestCaptureJournalText";
import { readCaptureJournalFile } from "./readCaptureJournalFile";
import { restoreCaptureJournalNumbers } from "./restoreCaptureJournalNumbers";

/**
 * Reuse the cell's still only when its entry is sealed, names this capture,
 * index and still, and the still's bytes hash to the recorded SHA-256.
 *
 * A still that cannot be proven is drawn again: an entry or still the folder
 * cannot read, text that is not JSON or not a sealed entry, and an entry whose
 * seal fails. Only those are taken as unproven; any other error propagates.
 * Once the seal holds, the entry is the journal's own writing, so its content
 * is read as written.
 */
export async function proveCaptureJournalEntry(
  folder: Pick<IAutoMovieCaptureFolder, "read">,
  cell: Pick<IAutoMovieCaptureCell, "name" | "index">,
  identity: string,
): Promise<ICaptureJournalReuse | null> {
  const file: string = `${cell.name}.png`;
  const text: Uint8Array | null = await readCaptureJournalFile(
    folder,
    captureJournalEntryName(cell),
  );
  if (text === null) return null;
  const sealed: ISealedCaptureJournalEntry | null =
    decodeSealedCaptureJournalEntry(new TextDecoder().decode(text));
  if (sealed === null) return null;
  const { entry } = sealed;
  if (sealed.seal !== digestCaptureJournalText(JSON.stringify(entry)))
    return null;
  const content: ICaptureJournalContent = restoreCaptureJournalNumbers(
    entry.content,
    entry.numbers,
  );
  const row: CaptureJournalDrawnRow = content.row;
  if (
    entry.identity !== identity ||
    row.index !== cell.index ||
    row.name !== cell.name ||
    row.file !== file
  )
    return null;
  const bytes: Uint8Array | null = await readCaptureJournalFile(folder, file);
  if (
    bytes === null ||
    readSha256Hex(AutoMovieGeometryPicture.digestAutoMovieBytes(bytes)) !==
      row.fileSha256
  )
    return null;
  return {
    bytes,
    picture: await decodeRasterPng(bytes),
    row,
    diagnostics: content.diagnostics,
  };
}
