/**
 * A switch: on for the empty string, `1` or `true`, off for `0` or `false`.
 */
export function flag(
  key: string,
  text: string | null | undefined,
  absent: boolean,
): boolean {
  if (text === null || text === undefined) return absent;
  if (text === "" || text === "1" || text === "true") return true;
  if (text === "0" || text === "false") return false;
  throw new Error(`Inspection ${key} "${text}" is not 1, true, 0 or false`);
}
