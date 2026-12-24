import type { IPhotoFit } from "./IPhotoFit";
import { readGzipJson } from "./readGzipJson";
import { readPhotoFit } from "./readPhotoFit";

/** The site serves the gzip file itself. Decode it identically in CI and the browser. */
export async function decodePhotoFit(
  bytes: ArrayBuffer,
  stage: string,
  description?: Pick<IPhotoFit, "controls" | "views" | "penalty">,
): Promise<IPhotoFit> {
  return readPhotoFit(await readGzipJson(bytes), stage, description);
}
