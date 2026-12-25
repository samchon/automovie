import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { readSha256Hex } from "./readSha256Hex";

/**
 * Digest a sequence as the digests of its frames in lines of text, so a reader
 * computes it again from the record alone.
 */
export function digestFrameSequence(frames: readonly string[]): string {
  return readSha256Hex(
    AutoMovieGeometryPicture.digestAutoMovieBytes(
      new TextEncoder().encode(
        frames.map((sha256: string): string => `${sha256}\n`).join(""),
      ),
    ),
  );
}
