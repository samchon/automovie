import { assertionNumbers } from "@automovie/config/assertion-numbers";
import { execFileSync } from "node:child_process";
import { API, type RetainedSourceFile } from "typescript/sync";

const [base, head] = process.argv.slice(2);
for (const revision of [base, head])
  if (!/^[0-9a-f]{40}$/u.test(revision))
    throw new Error("Expected the pull request base and head commit IDs.");

function git(args: string[], input?: string): Buffer {
  return execFileSync("git", ["--no-optional-locks", ...args], {
    input,
    maxBuffer: Infinity,
  });
}

// The raw records carry NUL-delimited names and both blob IDs in patch order.
const diff: string = git([
  "diff", "--patch-with-raw", "--no-abbrev", "--find-renames", "-z", "-U0",
  "--no-ext-diff", "--no-textconv", "--no-color", "--text",
  `${base}...${head}`, "--", "*.test.*", "*.spec.*", ":(glob)**/src/internal/test/**",
]).toString();
const boundary: number = diff.indexOf("\0\0");
if (diff && boundary < 0) throw new Error("Expected raw records before patches.");
const fields: string[] = diff.slice(0, boundary).split("\0");
const patches: string[] = diff.slice(boundary + 2).split(/^diff --git /mu);
interface IChange {
  from: string;
  to: string;
  old: string;
  next: string;
  patch: string;
}
const files: IChange[] = [];
const ids: string[] = [];
for (let index: number = 0, part: number = 1; index < fields.length && diff; ++part) {
  const [, , old, next, status] = fields[index++].split(" ");
  const from: string = fields[index++];
  const to: string = status.startsWith("R") ? fields[index++] : from;
  if (old === next || !/(?:\.(?:test|spec)|\/src\/internal\/test\/.+)\.[cm]?[jt]sx?$/u.test(to)) continue;
  if (!patches[part]) throw new Error("Missing patch for a changed test.");
  files.push({ from, to, old, next, patch: patches[part] });
  for (const id of [old, next]) if (!/^0+$/u.test(id)) ids.push(id);
}

// Read committed sources in one batch. A blob's length is in bytes, not UTF-16.
const blobs: Buffer = ids.length
  ? git(["cat-file", "--batch"], ids.join("\n") + "\n")
  : Buffer.alloc(0);
let offset: number = 0;
function read(file: string, id: string): RetainedSourceFile | undefined {
  if (/^0+$/u.test(id)) return undefined;
  const end: number = blobs.indexOf(10, offset);
  const [hash, kind, size] = blobs.toString("utf8", offset, end).split(" ");
  if (hash !== id || kind !== "blob") throw new Error("Missing test source.");
  offset = end + 1 + Number(size);
  if (blobs[offset] !== 10) throw new Error("Truncated test source.");
  const source: string = blobs.toString("utf8", end + 1, offset++);
  return api.createSourceFile(file, source);
}

console.log(`Assertion literals in ${base}...${head} (-old line, +new line)`);
const api: API = new API({ cwd: process.cwd() });
let changed: number = 0;
try {
  for (const { from, to, old, next, patch } of files) {
    const before: RetainedSourceFile | undefined = read(from, old);
    const after: RetainedSourceFile | undefined = read(to, next);
    try {
      const rows: string[] = assertionNumbers(
        before?.sourceFile, after?.sourceFile, patch,
      );
      if (!rows.length) continue;
      ++changed;
      const path: string = from === to ? to : `${from} -> ${to}`;
      console.log(JSON.stringify(path).replaceAll("#", "\\u0023"));
      console.log(rows.join("\n"));
    } finally {
      before?.dispose();
      after?.dispose();
    }
  }
} finally {
  api.close();
}
console.log(`${changed} of ${files.length} changed test files have numeric assertion edits.`);
