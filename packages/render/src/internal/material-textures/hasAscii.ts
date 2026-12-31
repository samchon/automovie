/** Whether `bytes` holds `text` as ASCII at `offset`. */
export function hasAscii(bytes: Uint8Array, offset: number, text: string): boolean {
  if (offset + text.length > bytes.length) return false;
  for (let i: number = 0; i < text.length; ++i)
    if (bytes[offset + i] !== text.charCodeAt(i)) return false;
  return true;
}
