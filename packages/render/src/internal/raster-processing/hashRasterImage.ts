import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { IAutoMovieRenderRasterHost } from "../../picture/IAutoMovieRenderRasterHost";
import { digestRasterBytes } from "./digestRasterBytes";

/** Hash the size and RGB bytes of a picture (8-bit RGBA or 16-bit `rgba64le`) as `sha256:` plus lowercase hex. */
export function hashRasterImage(
  image: IAutoMovieRasterImage,
  host?: Pick<IAutoMovieRenderRasterHost, "digestSha256">,
): string {
  const { width, height, pixels } = image;
  const count: number = width * height;
  const deep: boolean = pixels.length === count * 8;
  if (!deep && pixels.length !== count * 4)
    throw new Error("Raster pixels do not match its size");
  const sampleBytes: number = deep ? 6 : 3;
  const pixelBytes: number = deep ? 8 : 4;

  const bytes: Uint8Array = new Uint8Array(8 + count * sampleBytes);
  const header: DataView = new DataView(bytes.buffer);
  header.setUint32(0, width);
  header.setUint32(4, height);
  let source: number = 0;
  const end: number = pixels.length;
  let destination: number = 8;
  while (source < end) {
    for (let byte: number = 0; byte < sampleBytes; ++byte)
      bytes[destination + byte] = pixels[source + byte]!;
    source += pixelBytes;
    destination += sampleBytes;
  }
  return digestRasterBytes(bytes, host);
}
