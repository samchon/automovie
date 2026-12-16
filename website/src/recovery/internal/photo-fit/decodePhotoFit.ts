import { type IPhotoFit, readPhotoFit } from "./readPhotoFit";

/** The site serves the gzip file itself. Decode it identically in CI and the browser. */
export async function decodePhotoFit(bytes: ArrayBuffer, stage: "preview" | "release"): Promise<IPhotoFit> {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return readPhotoFit(await new Response(stream).json(), stage);
}
