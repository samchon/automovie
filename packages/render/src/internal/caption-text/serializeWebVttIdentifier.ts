import { isWebVttIdentifier } from "./isWebVttIdentifier";

/**
 * Return valid WebVTT header text or a cue identifier verbatim, or throw.
 *
 * @param value The authored identifier.
 * @returns The unchanged identifier.
 */
export function serializeWebVttIdentifier(value: string): string {
  if (isWebVttIdentifier(value) === false)
    throw new Error(
      "WebVTT header and cue identifiers must be non-empty and must not contain a line break or -->.",
    );
  return value;
}
