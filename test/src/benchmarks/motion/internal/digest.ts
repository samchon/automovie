import { createHash } from "node:crypto";

import { stringifyObservation } from "./stringifyObservation.ts";

/**
 * SHA-256 of a value: of the bytes of a string or a view, or of the JSON of
 * anything else, in which an absent value, a negative zero and a number that is
 * not finite keep their own marks.
 */
export function digest(value: unknown): string {
  const bytes: string | NodeJS.ArrayBufferView = typeof value === "string" || ArrayBuffer.isView(value)
    ? value as string | NodeJS.ArrayBufferView
    : stringifyObservation(value);
  return createHash("sha256").update(bytes).digest("hex");
}
