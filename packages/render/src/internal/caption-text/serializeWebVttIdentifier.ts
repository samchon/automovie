import { isWebVttIdentifier } from "./isWebVttIdentifier";

/** Return header text or a cue identifier verbatim. Throw if invalid. */
export function serializeWebVttIdentifier(value: string): string {
  if (isWebVttIdentifier(value) === false)
    throw new Error(
      "WebVTT header and cue identifiers must be non-empty and must not contain a line break or -->.",
    );
  return value;
}
