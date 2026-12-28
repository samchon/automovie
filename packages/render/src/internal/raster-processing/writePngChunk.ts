import type { IAutoMovieRenderRasterHost } from "../../picture/IAutoMovieRenderRasterHost";
import { crcPngChunk } from "./crcPngChunk";

/**
 * One PNG chunk: length, type, data and CRC-32 of type and data.
 */
export function writePngChunk(
  type: string,
  data: Uint8Array,
  host?: Pick<IAutoMovieRenderRasterHost, "crc32">,
): Uint8Array {
  const out: Uint8Array = new Uint8Array(12 + data.length);
  const view: DataView = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let index: number = 0; index < 4; index++)
    out[4 + index] = type.charCodeAt(index);
  out.set(data, 8);
  view.setUint32(
    8 + data.length,
    crcPngChunk(out.subarray(4, 8 + data.length), host),
  );
  return out;
}
