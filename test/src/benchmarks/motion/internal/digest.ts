import { createHash } from "node:crypto";

/**
 * SHA-256 of a value: of the bytes of a string or a view, or of the JSON of
 * anything else, in which an absent value, a negative zero and a number that is
 * not finite keep their own marks.
 */
export function digest(value: unknown): string {
  const bytes: string | NodeJS.ArrayBufferView = typeof value === "string" || ArrayBuffer.isView(value)
    ? value as string | NodeJS.ArrayBufferView
    : evidence(value);
  return createHash("sha256").update(bytes).digest("hex");
}

function evidence(value: unknown): string {
  return JSON.stringify(value, (_: string, item: unknown): unknown => {
    if (item === undefined) return { $undefined: true };
    if (Object.is(item, -0)) return { $number: "-0" };
    if (typeof item === "number" && !Number.isFinite(item))
      return { $number: String(item) };
    return item;
  });
}
