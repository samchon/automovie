import type { ICaptureFolder } from "./ICaptureFolder";

/**
 * Delete a claimed file of a capture folder and forget it as written; a file
 * that does not exist is not an error.
 *
 * It rejects a name that was not claimed.
 */
export async function removeCaptureFolderFile(
  folder: ICaptureFolder,
  name: string,
): Promise<void> {
  if (!folder.claimed.has(name))
    throw new Error(`A capture removed ${name} without claiming it`);
  await folder.storage.rm(`${folder.directory}/${name}`, { force: true });
  folder.written.delete(name);
}
