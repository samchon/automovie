import crypto from "node:crypto";
import fs from "node:fs";

import type { IPlaygroundRefusal } from "@automovie/gallery";

/** A verified gallery result: a gzipped baked take, or why nothing can be drawn. */
export type BakeResult = BakeResult.ITake | BakeResult.IRefusal;
export namespace BakeResult {
  /** What is drawn, gzipped in `BakedTake`'s format with what is wrong with it. */
  export interface ITake {
    type: "take";
    bytes: Buffer;
  }

  /** The findings of a composition with nothing to draw. */
  export interface IRefusal {
    type: "refusal";

    /** The first finding's kind; `base` when an act needs another entry base. */
    kind: string;

    message: string;
  }
}

/** The named scene checks' verdict on a take the bake played. */
export interface IBakeCheck {
  /**
   * Why the take fails the scene checks, one line per failure, or null when it
   * plays as declared and every reading holds.
   */
  failure: string | null;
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
  write(file, key, type, bytes);
}

/**
 * Read a result written for the requested input key with its bytes intact, or
 * null for a missing, foreign, truncated or corrupted file. Only this writer
 * produces results, and the process never writes an internal error as a refusal,
 * so the digest is the whole admission.
 */
export function readBakeResult(file: string, key: string): BakeResult | null {
  const found: IRecord | null = read(file, key);
  if (found === null) return null;
  if (found.type === "take") return { type: "take", bytes: found.bytes };
  if (found.type !== "refusal") return null;
  const { kind, message }: IPlaygroundRefusal = JSON.parse(
    found.bytes.toString("utf8"),
  );
  return { type: "refusal", kind, message };
}

/**
 * Write one staged verdict under its check key, framed and admitted as a result
 * is. The caller promotes the file after reading it back.
 */
export function writeBakeCheck(
  file: string,
  key: string,
  check: IBakeCheck,
): void {
  write(file, key, "check", Buffer.from(JSON.stringify(check)));
}

/**
 * Read a verdict written for the requested check key with its bytes intact, or
 * null for a missing, foreign, truncated or corrupted file.
 */
export function readBakeCheck(file: string, key: string): IBakeCheck | null {
  const found: IRecord | null = read(file, key);
  return found === null || found.type !== "check"
    ? null
    : (JSON.parse(found.bytes.toString("utf8")) as IBakeCheck);
}

/** A framed record's type and its admitted bytes. */
interface IRecord {
  type: string;
  bytes: Buffer;
}

function write(file: string, key: string, type: string, bytes: Buffer): void {
  const header: Buffer = Buffer.from(`${key} ${type} ${digest(bytes)}\n`);
  fs.writeFileSync(file, Buffer.concat([header, bytes]), { flag: "wx" });
}

function read(file: string, key: string): IRecord | null {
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
  return { type, bytes };
}

function digest(bytes: Buffer): string {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}
