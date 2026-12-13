import assert from "node:assert/strict";
import crypto from "node:crypto";
import { test } from "vitest";

import { digestBakeFiles, type IBakeDigest } from "./digestBakeFiles";

test("a bake reads each shared input once per snapshot and preserves independent keys", () => {
  // One source enters both the take and its checks. A check-only edit must
  // leave the take key intact and change the verdict on the next snapshot.
  const groups: IBakeDigest[] = [
    { prefix: "take\0", files: new Set(["z", "a"]) },
    { prefix: "judge\0", files: new Set(["b", "a"]) },
    { prefix: "empty\0", files: new Set() },
  ];
  const source: Map<string, Buffer> = new Map([
    ["a", Buffer.from("\u20ac")],
    ["z", Buffer.from("1")],
    ["b", Buffer.from("2")],
  ]);
  const reads: string[] = [];
  function read(name: string): Buffer {
    reads.push(name);
    return source.get(name)!;
  }
  const first: string[] = digestBakeFiles(groups, read);
  source.set("b", Buffer.from("3"));
  const next: string[] = digestBakeFiles(groups, read);
  function sha256(frame: string): string {
    return crypto.createHash("sha256").update(frame).digest("hex");
  }
  assert.deepEqual(first, [
    sha256("take\0" + "a\0" + "3\0" + "\u20ac" + "z\0" + "1\0" + "1"),
    sha256("judge\0" + "a\0" + "3\0" + "\u20ac" + "b\0" + "1\0" + "2"),
    sha256("empty\0"),
  ]);
  assert.deepEqual(next, [
    first[0],
    sha256("judge\0" + "a\0" + "3\0" + "\u20ac" + "b\0" + "1\0" + "3"),
    first[2],
  ]);
  assert.deepEqual(
    reads.sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)),
    ["a", "a", "b", "b", "z", "z"],
  );
});
