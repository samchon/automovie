import { AutoMovieEnginePicture } from "@automovie/engine";
import type { IAutoMovieRasterImage } from "@automovie/interface";

/** Hash the size and RGB bytes of a picture as `sha256:` plus lowercase hex. */
export function hashRasterImage(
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
