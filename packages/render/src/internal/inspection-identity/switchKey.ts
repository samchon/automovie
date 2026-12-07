/**
 * A switch's key: the text before its first `=`, or the whole switch.
 */
export function switchKey(written: string): string {
  return written.split("=")[0]!;
}
