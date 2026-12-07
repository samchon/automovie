import type {
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureFolder,
} from "@automovie/interface";

import type { ICaptureFolder } from "./ICaptureFolder";
import { claimCaptureFolder } from "./claimCaptureFolder";
import { closeCaptureFolder } from "./closeCaptureFolder";
import { readCaptureFolderFile } from "./readCaptureFolderFile";
import { removeCaptureFolderFile } from "./removeCaptureFolderFile";
import { writeCaptureFolder } from "./writeCaptureFolder";

/**
 * The folder port a capture run takes, over an opened folder: its round names
 * and comparison, and each operation acting on that same folder.
 */
export function createCaptureFolderPort(
  folder: ICaptureFolder,
): IAutoMovieCaptureFolder {
  return {
    round: folder.round,
    compare: folder.compare,
    earlier: folder.earlier,
    claim: (names: readonly string[]): Promise<void> =>
      claimCaptureFolder(folder, names),
    write: (name: string, data: Uint8Array | string): Promise<void> =>
      writeCaptureFolder(folder, name, data),
    remove: (name: string): Promise<void> =>
      removeCaptureFolderFile(folder, name),
    read: (name: string, earlier: boolean = false): Promise<Uint8Array> =>
      readCaptureFolderFile(folder, name, earlier),
    close: (
      record: Omit<IAutoMovieCaptureCompleteRecord, "files" | "state">,
    ): Promise<IAutoMovieCaptureCompleteRecord> =>
      closeCaptureFolder(folder, record),
  };
}
