import type { IAutoMovieCaptureFolder } from "@automovie/interface";

/**
 * A journal file's bytes, or null when the folder cannot read them. The
 * folder port rejects a missing file and a storage failure alike, and either
 * leaves the still unproven; a storage that fails for good is reported by the
 * redraw's own write.
 */
export async function readCaptureJournalFile(
  folder: Pick<IAutoMovieCaptureFolder, "read">,
  name: string,
): Promise<Uint8Array | null> {
  try {
    return await folder.read(name);
  } catch {
    return null;
  }
}
