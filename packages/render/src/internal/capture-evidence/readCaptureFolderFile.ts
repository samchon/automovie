import { AutoMovieGeometryCaptureRecord } from "@automovie/geometry";

import type { ICaptureFolder } from "./ICaptureFolder";

/**
 * Read a file of a capture folder, or with `earlier` of the compared round's
 * folder.
 *
 * It rejects a name that is not one plain file name, and `earlier` when the
 * folder compares against no round.
 */
export async function readCaptureFolderFile(
  folder: ICaptureFolder,
  name: string,
  earlier: boolean,
): Promise<Uint8Array> {
  if (!AutoMovieGeometryCaptureRecord.isFileName(name))
    throw new Error(`A capture cannot read "${name}"`);
  if (earlier && folder.reference === null)
    throw new Error("This capture compares against no round");
  return folder.storage.readFile(
    `${earlier ? folder.reference : folder.directory}/${name}`,
  );
}
