/** Accept nonempty WebVTT identifiers without line breaks or `-->`. */
export function isWebVttIdentifier(value: string): boolean {
  return (
    value.length > 0 &&
    /[\r\n]/u.test(value) === false &&
    value.includes("-->") === false
  );
}
