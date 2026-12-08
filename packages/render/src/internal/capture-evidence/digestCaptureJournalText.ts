import { AutoMovieEnginePicture } from "@automovie/engine";

/** The SHA-256 digest of a text's UTF-8 bytes. */
export function digestCaptureJournalText(text: string): string {
  return AutoMovieEnginePicture.digestAutoMovieBytes(
    new TextEncoder().encode(text),
  );
}
