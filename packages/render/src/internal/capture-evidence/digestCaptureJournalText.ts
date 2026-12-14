import { AutoMovieCorePicture } from "@automovie/core";

/** The SHA-256 digest of a text's UTF-8 bytes. */
export function digestCaptureJournalText(text: string): string {
  return AutoMovieCorePicture.digestAutoMovieBytes(
    new TextEncoder().encode(text),
  );
}
