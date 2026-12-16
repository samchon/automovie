import type { IPhotoModelFile } from "./IPhotoModelFile";

/**
 * Check fetched bytes against a pinned file's length and SHA-256.
 *
 * @param file The pinned file.
 * @param bytes The fetched bytes.
 * @returns Whether both match.
 */
export async function verifyPhotoModelFile(
  file: IPhotoModelFile,
  bytes: ArrayBuffer,
): Promise<boolean> {
  if (bytes.byteLength !== file.bytes) return false;
  const digest: Uint8Array = new Uint8Array(
    await crypto.subtle.digest("SHA-256", bytes),
  );
  let hex: string = "";
  for (const byte of digest) hex += byte.toString(16).padStart(2, "0");
  return hex === file.sha256;
}
