import type { IPngColourType } from "./IPngColourType";
import type { IPngHeader } from "./IPngHeader";
import { PNG_COLOUR_TYPES } from "./PNG_COLOUR_TYPES";

/**
 * Read the header chunk of a PNG file. It refuses a missing or cut header, an
 * empty size and a colour type, bit depth, compression, filter or interlace
 * method the specification does not know, each with the reason.
 *
 * @param data The data of the `IHDR` chunk, or null when the file has none.
 * @reference W3C PNG specification, third edition, section 11.2.1.
 */
export function readPngHeader(data: Uint8Array | null): IPngHeader {
  if (data === null || data.length !== 13)
    throw new Error("The PNG has no valid IHDR chunk");
  const fields: DataView = new DataView(
    data.buffer,
    data.byteOffset,
    data.byteLength,
  );
  const width: number = fields.getUint32(0);
  const height: number = fields.getUint32(4);
  const depth: number = data[8]!;
  const colour: number = data[9]!;
  const form: IPngColourType | undefined = PNG_COLOUR_TYPES[colour];
  if (width === 0 || height === 0)
    throw new Error(`The PNG's size ${width}x${height} is empty`);
  if (form === undefined)
    throw new Error(`PNG colour type ${colour} is unknown`);
  if (!form.depths.includes(depth))
    throw new Error(`PNG colour type ${colour} has no bit depth ${depth}`);
  if (data[10] !== 0 || data[11] !== 0)
    throw new Error("The PNG's compression or filter method is unknown");
  if (data[12]! > 1) throw new Error("The PNG's interlace method is unknown");
  return { width, height, depth, colour, form, interlaced: data[12] === 1 };
}
