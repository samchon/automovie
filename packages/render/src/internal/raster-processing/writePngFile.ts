import type { IAutoMovieRenderRasterHost } from "../../picture/IAutoMovieRenderRasterHost";
import { SIGNATURE } from "./SIGNATURE";
import { writePngChunk } from "./writePngChunk";

/**
 * Write a PNG file, not interlaced, from rows that already carry their filter
 * bytes.
 *
 * The rows become one RFC 1950 zlib stream via the injected host `deflate` when
 * supplied, or the standard web `CompressionStream("deflate")` otherwise.
 *
 * @param depth Bits of a sample.
 * @param colour The number of the colour type.
 * @param notes The chunks between header and image data, such as `sRGB`.
 */
export async function writePngFile(
  {
    width,
    height,
    depth,
    colour,
  }: { width: number; height: number; depth: 8 | 16; colour: 0 | 2 | 4 | 6 },
  notes: readonly Uint8Array[],
  rows: Uint8Array<ArrayBuffer>,
  host?: Pick<IAutoMovieRenderRasterHost, "deflate" | "crc32">,
): Promise<Uint8Array> {
  const compressed: Uint8Array =
    host?.deflate !== undefined
      ? await host.deflate(rows)
      : new Uint8Array(
          await new Response(
            new Blob([rows])
              .stream()
              .pipeThrough(new CompressionStream("deflate")),
          ).arrayBuffer(),
        );
  const header: Uint8Array = new Uint8Array(13);
  const fields: DataView = new DataView(header.buffer);
  fields.setUint32(0, width);
  fields.setUint32(4, height);
  header[8] = depth;
  header[9] = colour;

  const parts: Uint8Array[] = [
    Uint8Array.from(SIGNATURE),
    writePngChunk("IHDR", header, host),
    ...notes,
    writePngChunk("IDAT", compressed, host),
    writePngChunk("IEND", new Uint8Array(0), host),
  ];
  const file: Uint8Array = new Uint8Array(
    parts.reduce(
      (sum: number, part: Uint8Array): number => sum + part.length,
      0,
    ),
  );
  let at: number = 0;
  for (const part of parts) {
    file.set(part, at);
    at += part.length;
  }
  return file;
}
