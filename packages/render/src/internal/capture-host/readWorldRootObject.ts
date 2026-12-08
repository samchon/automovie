import type { WorldRootFields } from "./WorldRootFields";
import { worldRootObjectFields } from "./worldRootObjectFields";

/**
 * A JSON object read from UTF-8 bytes, or null when the bytes are not UTF-8,
 * not JSON or not an object. Only those decode failures, the strict decoder's
 * `TypeError` and the parser's `SyntaxError`, are taken as null.
 */
export function readWorldRootObject(bytes: Uint8Array): WorldRootFields | null {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (error) {
    if (error instanceof TypeError || error instanceof SyntaxError) return null;
    throw error;
  }
  return worldRootObjectFields(value) ?? null;
}
