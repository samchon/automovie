/**
 * Check whether text can be written verbatim as a WebVTT identifier.
 *
 * @param value Candidate header text or cue identifier.
 * @returns `true` when nonempty and free of line breaks and `-->`.
 */
export function isWebVttIdentifier(value: string): boolean {
  return (
    value.length > 0 &&
    /[\r\n]/u.test(value) === false &&
    value.includes("-->") === false
  );
}
