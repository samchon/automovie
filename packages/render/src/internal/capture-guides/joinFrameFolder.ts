/** A file name in its folder, or the bare name when there is no folder. */
export function joinFrameFolder(folder: string, name: string): string {
  return folder === "" ? name : `${folder}/${name}`;
}
