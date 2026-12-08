/**
 * The 64 hexadecimal digits of a `sha256:` digest.
 */
export function readSha256Hex(digest: string): string {
  return digest.slice("sha256:".length);
}
