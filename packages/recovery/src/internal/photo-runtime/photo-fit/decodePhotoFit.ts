import { readGzipJson } from "./readGzipJson";
import { readPhotoFit, type IPhotoFit } from "./readPhotoFit";

/** The site serves the gzip file itself. Decode it identically in CI and the browser. */
export async function decodePhotoFit(
  bytes: ArrayBuffer,
  stage: "preview" | "release",
): Promise<IPhotoFit> {
  return readPhotoFit(await readGzipJson(bytes), stage);
}
