import type { INodeZlib } from "./INodeZlib";
import { SIGNATURE } from "./SIGNATURE";
import { readNodeZlib } from "./readNodeZlib";
import { writePngChunk } from "./writePngChunk";

/**
 * Write a PNG file, not interlaced, from rows that already carry their filter
 * bytes.
 *
 * The rows become one RFC 1950 zlib stream: `zlib.deflateSync` at level 1
 * through `process.getBuiltinModule("node:zlib")` on Node, and
 * `CompressionStream("deflate")` in a page, so the module imports no Node
 * built-in and the encoding is asynchronous.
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
): Promise<Uint8Array> {
  const zlib: INodeZlib | undefined = readNodeZlib();
  const compressed: Uint8Array =
    zlib !== undefined
      ? zlib.deflateSync(rows, { level: 1 })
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
    writePngChunk("IHDR", header),
    ...notes,
    writePngChunk("IDAT", compressed),
    writePngChunk("IEND", new Uint8Array(0)),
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
