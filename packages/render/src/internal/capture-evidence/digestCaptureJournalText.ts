import { AutoMovieGeometryPicture } from "@automovie/geometry";
/** The SHA-256 digest of a text's UTF-8 bytes. */
export function digestCaptureJournalText(text: string): string {
  return AutoMovieGeometryPicture.digestAutoMovieBytes(
    new TextEncoder().encode(text),
  );
}
