// node --expose-gc --max-old-space-size=8192 --experimental-strip-types test/src/benchmarks/models/skin.cts <person>@body-matrix [--check]
const { buildSync, stop }: typeof import("esbuild") = require("esbuild");
const { createHash }: typeof import("node:crypto") = require("node:crypto");
const { join }: typeof import("node:path") = require("node:path");
const { compileFunction }: typeof import("node:vm") = require("node:vm");

const source: string = buildSync({
  stdin: {
    resolveDir: join(__dirname, "../../../../packages"),
    contents: `
      import { comparePreparedCaptures } from "./human/src/internal/test/preparation-trace/comparePreparedCaptures";
      comparePreparedCaptures().catch(error => {
        console.error(error);
        process.exitCode = 1;
      });
    `,
  },
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "es2022",
  write: false,
}).outputFiles[0]!.text;
console.info(
  JSON.stringify({
    bundle: createHash("sha256").update(source).digest("hex"),
    node: process.version,
  }),
);
// Release the native bundler before retaining the two skin publications.
stop().then((): void => {
  compileFunction(source, ["require"])(require);
}).catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
