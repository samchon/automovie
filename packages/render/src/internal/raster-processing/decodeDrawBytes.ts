import type { INodeBufferConstructor } from "./INodeBufferConstructor";
import { readNodeBuffer } from "./readNodeBuffer";

/**
 * Decode the Base64 bytes a draw page returns: directly via TC39
 * `Uint8Array.fromBase64` when available, else Node's native
 * `Buffer.from(..., "base64")`, else `atob`.
 */
export function decodeDrawBytes(text: string): Uint8Array {
  const fromBase64: ((value: string) => Uint8Array) | undefined = (
    Uint8Array as IUint8ArrayWithFromBase64
  ).fromBase64;
  if (fromBase64 !== undefined) return fromBase64(text);
  const buffer: INodeBufferConstructor | undefined = readNodeBuffer();
  if (buffer !== undefined) return buffer.from(text, "base64");
  const binary: string = atob(text);
  const out: Uint8Array = new Uint8Array(binary.length);
  for (let index: number = 0; index < binary.length; index++)
    out[index] = binary.charCodeAt(index);
  return out;
}

interface IUint8ArrayWithFromBase64 {
  fromBase64?(text: string): Uint8Array;
}
