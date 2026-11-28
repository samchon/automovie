import crypto from "node:crypto";
import fs from "node:fs";

import type { IPlaygroundRefusal } from "../src/playground/structures/IPlaygroundRefusal";

/** A verified gallery result: a gzipped baked take or an authored refusal. */
export type BakeResult = BakeResult.ITake | BakeResult.IRefusal;
export namespace BakeResult {
  /** A computed take, gzipped in `BakedTake`'s format. */
  export interface ITake {
    type: "take";
    bytes: Buffer;
  }

  /** A refusal the packages gave for the composition. */
  export interface IRefusal {
    type: "refusal";
    message: string;
  }
}

/**
 * Write one staged result under its input key with the digest of its bytes. The
 * caller promotes the file after reading it back.
 */
export function writeBakeResult(
  file: string,
  key: string,
  type: BakeResult["type"],
  bytes: Buffer,
): void {
  const header: Buffer = Buffer.from(`${key} ${type} ${digest(bytes)}\n`);
  fs.writeFileSync(file, Buffer.concat([header, bytes]), { flag: "wx" });
}

/**
 * Read a result written for the requested input key with its bytes intact, or
 * null for a missing, foreign, truncated or corrupted file. Only this writer
 * produces results, and the worker never writes an internal error as a refusal,
 * so the digest is the whole admission.
 */
export function readBakeResult(file: string, key: string): BakeResult | null {
  let result: Buffer;
  try {
    result = fs.readFileSync(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
  const newline: number = result.indexOf(10);
  if (newline < 0) return null;
  const [input, type, hash]: string[] = result
    .toString("ascii", 0, newline)
    .split(" ");
  const bytes: Buffer = result.subarray(newline + 1);
  if (input !== key || hash !== digest(bytes)) return null;
  return type === "take"
    ? { type, bytes }
    : {
        type: "refusal",
        message: (JSON.parse(bytes.toString("utf8")) as IPlaygroundRefusal)
          .message,
      };
}

function digest(bytes: Buffer): string {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}
