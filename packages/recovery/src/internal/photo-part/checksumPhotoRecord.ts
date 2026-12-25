/** Write a payload with a checksum that covers the identity of its document. */
export async function checksumPhotoRecord(
  identity: string,
  payload: object,
): Promise<string> {
  const bytes: Uint8Array<ArrayBuffer> = new TextEncoder().encode(
    JSON.stringify([identity, payload]),
  );
  const digest: string = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (byte: number): string => byte.toString(16).padStart(2, "0"),
  ).join("");
  return JSON.stringify({ ...payload, digest });
}
