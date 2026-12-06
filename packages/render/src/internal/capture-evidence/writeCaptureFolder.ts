import type { ICaptureFolder } from "./ICaptureFolder";

/**
 * Write a claimed file of a capture folder and remember it as written.
 *
 * It rejects a name that was not claimed.
 */
export async function writeCaptureFolder(
  folder: ICaptureFolder,
  name: string,
  data: Uint8Array | string,
): Promise<void> {
  if (!folder.claimed.has(name))
    throw new Error(`A capture wrote ${name} without claiming it`);
  await folder.storage.writeFile(`${folder.directory}/${name}`, data);
  folder.written.add(name);
}
