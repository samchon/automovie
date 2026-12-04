/** Encode resolved draw bytes as standard padded Base64. */
export function encodeDrawBase64(
  bytes: Uint8Array & IByteArrayBase64,
): string {
  if (bytes.toBase64 !== undefined) return bytes.toBase64();

  let text: string = "";
  for (let offset: number = 0; offset < bytes.length; offset += CHUNK)
    text += String.fromCharCode(...bytes.subarray(offset, offset + CHUNK));
  return btoa(text);
}

/** Byte-array method available on newer browser engines. */
interface IByteArrayBase64 {
  toBase64?(): string;
}

/** Limit arguments per conversion on hosts without the byte-array method. */
const CHUNK: number = 0x8000;
