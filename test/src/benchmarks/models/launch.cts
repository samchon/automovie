// node --expose-gc --experimental-strip-types test/src/benchmarks/models/launch.cts <revision> [--time]
const { buildSync }: typeof import("esbuild") = require("esbuild");
const { createHash }: typeof import("node:crypto") = require("node:crypto");
const { compileFunction }: typeof import("node:vm") = require("node:vm");

/** Load workspace package roots in memory without publishing a bundle. */
const program: string = buildSync({
  stdin: {
    contents: 'import { run } from "./run"; run(source, process.argv.includes("--time"));',
    resolveDir: __dirname,
  },
  bundle: true,
  target: "es2022",
  platform: "node",
  format: "cjs",
  write: false,
}).outputFiles[0]!.text;
if (!process.argv[2] || process.argv[2].startsWith("-"))
  throw new Error("Supply the source revision before the optional --time flag");
compileFunction(program, ["require", "source"])(
  require,
  `${process.argv[2]}+sha256:${createHash("sha256").update(program).digest("hex")}`,
);
