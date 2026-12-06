import { runInNewContext } from "node:vm";

/** Create an empty RGB singleton in a different JavaScript realm. */
export function createForeignRecoveryPixelBuffer(): Uint8Array {
  return runInNewContext("new Uint8Array(3)") as Uint8Array;
}
