import { AutoMovieEnginePicture } from "@automovie/engine";
import type { IAutoMovieRasterImage } from "@automovie/interface";

/*
 * The content hash a capture records for a still: `sha256:` and 64 lowercase
 * hex digits over the picture's width and height, each a big-endian 32-bit
 * integer, followed by its red, green and blue bytes row by row.
 *
 * The hash covers the colours the PNG file stores and nothing of how they were
 * compressed, so two stills with equal pixels hash alike whatever encoder wrote
 * them, and a still decoded from its file hashes as it did when it was drawn.
 * Alpha is left out because the file drops it. Equal hashes establish that
 * nothing changed, not that the picture is right.
 *
 * The digest is the Engine's portable SHA-256, so the capture core runs in Node
 * and in a page outside a secure context and matches `createHash("sha256")`
 * over the same bytes.
 */
export function hashRasterImageImplementation(
  image: IAutoMovieRasterImage,
): string {
  const count: number = image.width * image.height;
  if (image.pixels.length !== count * 4)
    throw new Error("Raster pixels do not match its size");

  const bytes: Uint8Array = new Uint8Array(8 + count * 3);
  const header: DataView = new DataView(bytes.buffer);
  header.setUint32(0, image.width);
  header.setUint32(4, image.height);
  for (let pixel: number = 0; pixel < count; ++pixel) {
    const destination: number = 8 + pixel * 3;
    const source: number = pixel * 4;
    bytes[destination] = image.pixels[source]!;
    bytes[destination + 1] = image.pixels[source + 1]!;
    bytes[destination + 2] = image.pixels[source + 2]!;
  }
  return AutoMovieEnginePicture.digestAutoMovieBytes(bytes);
}
