import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { INodeCrypto } from "./INodeCrypto";
import { readNodeCrypto } from "./readNodeCrypto";

/** Hash the size and RGB bytes of a picture (8-bit RGBA or 16-bit `rgba64le`) as `sha256:` plus lowercase hex. */
export function hashRasterImage(
  image: IAutoMovieRasterImage,
): string {
  const { width, height, pixels } = image;
  const count: number = width * height;
  const deep: boolean = pixels.length === count * 8;
  if (!deep && pixels.length !== count * 4)
    throw new Error("Raster pixels do not match its size");
  const sampleBytes: number = deep ? 6 : 3;
  const pixelBytes: number = deep ? 8 : 4;

  const crypto: INodeCrypto | undefined = readNodeCrypto();
  if (crypto !== undefined) {
    const hash: ReturnType<INodeCrypto["createHash"]> =
      crypto.createHash("sha256");
    const headerBytes: Uint8Array = new Uint8Array(8);
    const headerView: DataView = new DataView(headerBytes.buffer);
    headerView.setUint32(0, width);
    headerView.setUint32(4, height);
    hash.update(headerBytes);
    const chunkSize: number = Math.min(CHUNK_PIXELS, count);
    if (chunkSize > 0) {
      const chunk: Uint8Array = new Uint8Array(chunkSize * sampleBytes);
      for (let base: number = 0; base < count; base += chunkSize) {
        const take: number = Math.min(chunkSize, count - base);
        let source: number = base * pixelBytes;
        const end: number = source + take * pixelBytes;
        let destination: number = 0;
        while (source < end) {
          for (let byte: number = 0; byte < sampleBytes; ++byte)
            chunk[destination + byte] = pixels[source + byte]!;
          source += pixelBytes;
          destination += sampleBytes;
        }
        hash.update(
          take === chunkSize ? chunk : chunk.subarray(0, destination),
        );
      }
    }
    return `sha256:${hash.digest("hex")}`;
  }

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
  return AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
}

/** Pixels packed per streaming SHA-256 update on Node hosts (48 KiB RGB). */
const CHUNK_PIXELS: number = 16_384;
