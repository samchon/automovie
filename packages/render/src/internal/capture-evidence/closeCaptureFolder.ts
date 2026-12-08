import type { IAutoMovieCaptureCompleteRecord } from "@automovie/interface";

import { CAPTURE_RECORD_FILE } from "./CAPTURE_RECORD_FILE";
import type { ICaptureFolder } from "./ICaptureFolder";
import { serializeCaptureRecord } from "./serializeCaptureRecord";

/**
 * Write a capture folder's `complete` record, listing every file written and
 * the record itself, after the supplied metadata.
 */
export async function closeCaptureFolder(
  folder: ICaptureFolder,
  record: Omit<IAutoMovieCaptureCompleteRecord, "files" | "state">,
): Promise<IAutoMovieCaptureCompleteRecord> {
  const complete: IAutoMovieCaptureCompleteRecord = {
    state: "complete",
    ...record,
    files: [...folder.written, CAPTURE_RECORD_FILE],
  };
  await folder.storage.writeFile(
    `${folder.directory}/${CAPTURE_RECORD_FILE}`,
    serializeCaptureRecord(complete),
  );
  return complete;
}
