import { AutoMovieGeometryCaptureRecord } from "@automovie/geometry";
import type { IAutoMovieCaptureRecord } from "@automovie/interface";

import { CAPTURE_RECORD_FILE } from "./CAPTURE_RECORD_FILE";
import type { ICaptureFolder } from "./ICaptureFolder";

/**
 * Own the given file names before writing them, by writing a `running` record
 * that lists every name claimed so far. In a resumed folder, the first claim
 * first deletes every kept file it does not name.
 *
 * It rejects a name that is not one plain file name, or the record's own name.
 */
export async function claimCaptureFolder(
  folder: ICaptureFolder,
  names: readonly string[],
): Promise<void> {
  for (const name of names) {
    if (
      !AutoMovieGeometryCaptureRecord.isFileName(name) ||
      name === CAPTURE_RECORD_FILE
    )
      throw new Error(`A capture cannot write "${name}" in its folder`);
    folder.claimed.add(name);
  }
  // The previous record still owns the kept files, so they go before the
  // new record replaces it.
  if (folder.kept !== null) {
    for (const file of folder.kept)
      if (!folder.claimed.has(file))
        await folder.storage.rm(`${folder.directory}/${file}`, { force: true });
    folder.kept = null;
  }
  const record: IAutoMovieCaptureRecord = {
    state: "running",
    files: [...folder.claimed],
  };
  await folder.storage.writeFile(
    `${folder.directory}/${CAPTURE_RECORD_FILE}`,
    JSON.stringify(record, null, 2),
  );
}
